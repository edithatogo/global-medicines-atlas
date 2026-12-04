"""Consumer package and OpenAPI compatibility contracts."""

from __future__ import annotations

import copy
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

from global_medicines_atlas import consumer_qualification
from global_medicines_atlas.consumer_qualification import (
    CompatibilityError,
    assert_openapi_compatible,
    installed_package_identity,
)

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "contracts/openapi-v1.json"


def test_cli_exposes_local_and_public_export_checks(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    from scripts import qualify_clean_consumer

    output = tmp_path / "receipt.json"
    local = tmp_path / "local.zip"
    result = tmp_path / "result.json"
    public = tmp_path / "public.zip"

    def fake_qualify(
        selected_output: Path,
        *,
        research_export: Path | None = None,
        research_result: Path | None = None,
        public_research_export: Path | None = None,
    ) -> dict[str, str]:
        assert (
            selected_output,
            research_export,
            research_result,
            public_research_export,
        ) == (output, local, result, public)
        return {"state": "both_formats_selected"}

    monkeypatch.setattr(qualify_clean_consumer, "qualify", fake_qualify)
    monkeypatch.setattr(
        sys,
        "argv",
        [
            "qualify_clean_consumer.py",
            "--output",
            str(output),
            "--research-export",
            str(local),
            "--research-result",
            str(result),
            "--public-research-export",
            str(public),
        ],
    )
    qualify_clean_consumer.main()
    assert json.loads(capsys.readouterr().out) == {
        "state": "both_formats_selected"
    }


def test_installed_probe_verifies_local_result_and_rejects_tampering(
    tmp_path: Path,
) -> None:
    from scripts import qualify_clean_consumer
    from tests import test_research_export_package

    from global_medicines_atlas.research_export_package import (
        build_research_export_package,
    )

    manifest, crate, lineage, result = (
        test_research_export_package._local_inputs()
    )
    archive = tmp_path / "__RESULT__.zip"
    archive.write_bytes(
        build_research_export_package(
            manifest=manifest, crate=crate, lineage=lineage
        ).archive_bytes()
    )
    sidecar = tmp_path / "__ARCHIVE__.json"
    sidecar.write_bytes(result)
    probe = qualify_clean_consumer._research_export_probe(archive, sidecar)
    output = qualify_clean_consumer._run(
        ["python", "-I", "-c", probe], environment=Path(sys.prefix)
    )
    receipt = json.loads(output)
    assert receipt["research_export"] == "passed"
    assert receipt["research_result_verified"] is True
    assert "1001" not in output
    public_manifest, public_crate, public_lineage = (
        test_research_export_package._inputs()
    )
    public = tmp_path / "public-metadata.zip"
    public.write_bytes(
        build_research_export_package(
            manifest=public_manifest, crate=public_crate, lineage=public_lineage
        ).archive_bytes()
    )
    both = qualify_clean_consumer._research_probes(
        Path(sys.prefix), archive, sidecar, public
    )
    assert both["public_research_export"] == "passed"
    assert both["public_research_result_verified"] is False
    assert both["research_result_verified"] is True
    sidecar.write_bytes(b"[]")
    with pytest.raises(
        RuntimeError, match="local research result digest differs"
    ):
        qualify_clean_consumer._run(
            ["python", "-I", "-c", probe], environment=Path(sys.prefix)
        )


@pytest.mark.parametrize("kind", ["oversized", "symlink", "orphan"])
def test_clean_consumer_rejects_invalid_result_before_build(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    kind: str,
) -> None:
    from scripts import qualify_clean_consumer

    sidecar = tmp_path / "result.json"
    sidecar.write_bytes(b"[]")
    archive = tmp_path / "metadata.zip"
    archive.write_bytes(b"placeholder; must not reach build")
    if kind == "oversized":
        with sidecar.open("wb") as stream:
            stream.truncate(1024 * 1024 + 1)
    elif kind == "symlink":
        link = tmp_path / "link.json"
        link.symlink_to(sidecar)
        sidecar = link

    def unexpected_build(
        _command: list[str], *, environment: Path | None = None
    ) -> str:
        del environment
        pytest.fail("invalid input must be rejected before build")

    monkeypatch.setattr(qualify_clean_consumer, "_run", unexpected_build)
    with pytest.raises(ValueError, match="research result"):
        qualify_clean_consumer.qualify(
            tmp_path / "receipt.json",
            research_export=None if kind == "orphan" else archive,
            research_result=sidecar,
        )


def test_clean_consumer_uses_and_checks_the_governed_runtime() -> None:
    from scripts import qualify_clean_consumer

    expected = qualify_clean_consumer._expected_python_version()
    probe = qualify_clean_consumer._consumer_probe()
    assert expected == "3.15.2"
    assert f"platform.python_version() == '{expected}'" in probe


def test_serving_probe_reports_early_subprocess_exit(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    from scripts import qualify_clean_consumer

    monkeypatch.setattr(
        qualify_clean_consumer, "_serving_server", lambda: "raise SystemExit(7)"
    )
    with pytest.raises(
        RuntimeError, match=r"exited before readiness \(status 7\)"
    ):
        qualify_clean_consumer._run([
            sys.executable,
            "-c",
            qualify_clean_consumer._serving_probe(
                tmp_path / "synthetic.duckdb"
            ),
        ])


def test_installed_serving_readiness_file_is_published_complete(
    tmp_path: Path,
) -> None:
    """A reader must not see a readiness file while its JSON is being written."""
    from scripts import qualify_clean_consumer

    ready = tmp_path / "ready.json"
    writing = tmp_path / "writing"
    release = tmp_path / "release"
    bootstrap = """
import sys, time, types
from pathlib import Path

uvicorn = types.ModuleType("uvicorn")
class Config:
    def __init__(self, *args, **kwargs):
        pass
class Server:
    def __init__(self, config):
        pass
    async def serve(self, *, sockets):
        pass
uvicorn.Config = Config
uvicorn.Server = Server
sys.modules["uvicorn"] = uvicorn
serving = types.ModuleType("global_medicines_atlas.serving")
serving.create_app = lambda: None
sys.modules["global_medicines_atlas.serving"] = serving

def delayed_write(path, content, **kwargs):
    with path.open("w", encoding="utf-8") as stream:
        Path(sys.argv[2]).touch()
        deadline = time.monotonic() + 10
        while not Path(sys.argv[3]).exists():
            if time.monotonic() > deadline:
                raise RuntimeError("readiness test was not released")
            time.sleep(0.01)
        return stream.write(content)
Path.write_text = delayed_write
"""
    with ThreadPoolExecutor(max_workers=1) as executor:
        future = executor.submit(
            qualify_clean_consumer._run,
            [
                sys.executable,
                "-c",
                bootstrap + qualify_clean_consumer._serving_server(),
                str(ready),
                str(writing),
                str(release),
            ],
        )
        try:
            deadline = time.monotonic() + 10
            while not writing.exists():
                assert not future.done(), "serving probe exited before writing"
                assert time.monotonic() < deadline, (
                    "serving probe did not write"
                )
                time.sleep(0.01)
            assert not ready.exists(), "partial readiness JSON became visible"
        finally:
            release.touch()
        future.result(timeout=10)
    assert json.loads(ready.read_text(encoding="utf-8"))["url"].startswith(
        "http://127.0.0.1:"
    )


def _baseline() -> dict[str, object]:
    return json.loads(BASELINE.read_text(encoding="utf-8"))


def test_clean_consumer_rejects_oversized_research_export_before_build(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Reject oversized optional input before building any artifacts."""
    from scripts import qualify_clean_consumer

    archive = tmp_path / "oversized.zip"
    with archive.open("wb") as stream:
        stream.truncate(8 * 1024 * 1024 + 1)

    def unexpected_build(
        _command: list[str], *, environment: Path | None = None
    ) -> str:
        del environment
        pytest.fail("an oversized input must be rejected before build")

    monkeypatch.setattr(qualify_clean_consumer, "_run", unexpected_build)
    with pytest.raises(
        ValueError, match="research export must be a bounded regular file"
    ):
        qualify_clean_consumer.qualify(
            tmp_path / "receipt.json", research_export=archive
        )


def test_installed_metadata_is_complete_and_dynamic_version_matches() -> None:
    identity = installed_package_identity()
    assert identity.name == "global-medicines-atlas"
    assert identity.version
    assert identity.summary
    assert set(identity.requires_python.split(",")) == {">=3.15.2", "<3.16"}


def test_installed_metadata_rejects_missing_required_field(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(
        consumer_qualification,
        "metadata",
        lambda _name: {
            "Name": "global-medicines-atlas",
            "Version": "1.0.0",
            "Summary": "",
            "Requires-Python": ">=3.15,<3.16",
        },
    )
    with pytest.raises(CompatibilityError) as exc_info:
        installed_package_identity()
    assert str(exc_info.value) == (
        "installed package metadata is incomplete: Summary"
    )


@pytest.mark.parametrize("missing_value", [None, ""])
def test_installed_metadata_reports_all_missing_fields_in_required_order(
    monkeypatch: pytest.MonkeyPatch, missing_value: object
) -> None:
    observed_names: list[str] = []
    monkeypatch.setattr(
        consumer_qualification,
        "metadata",
        lambda name: (
            observed_names.append(name)
            or {
                "Name": missing_value,
                "Version": "1.0.0",
                "Summary": missing_value,
                "Requires-Python": missing_value,
            }
        ),
    )

    with pytest.raises(CompatibilityError) as exc_info:
        installed_package_identity()

    assert observed_names == ["global-medicines-atlas"]
    assert str(exc_info.value) == (
        "installed package metadata is incomplete: "
        "Name, Summary, Requires-Python"
    )


def test_installed_metadata_rejects_runtime_version_disagreement(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(
        consumer_qualification,
        "metadata",
        lambda _name: {
            "Name": "global-medicines-atlas",
            "Version": "1.0.0",
            "Summary": "summary",
            "Requires-Python": ">=3.15,<3.16",
        },
    )
    monkeypatch.setattr(
        consumer_qualification, "version", lambda _name: "2.0.0"
    )
    with pytest.raises(CompatibilityError) as exc_info:
        installed_package_identity()
    assert str(exc_info.value) == "metadata and runtime versions disagree"


def test_installed_metadata_returns_exact_validated_identity(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    observed_metadata_names: list[str] = []
    observed_version_names: list[str] = []
    monkeypatch.setattr(
        consumer_qualification,
        "metadata",
        lambda name: (
            observed_metadata_names.append(name)
            or {
                "Name": "distribution-name",
                "Version": "3.4.5rc1",
                "Summary": "A precise summary",
                "Requires-Python": ">=3.15,<3.16",
            }
        ),
    )
    monkeypatch.setattr(
        consumer_qualification,
        "version",
        lambda name: observed_version_names.append(name) or "3.4.5rc1",
    )

    identity = installed_package_identity()

    assert observed_metadata_names == ["global-medicines-atlas"]
    assert observed_version_names == ["global-medicines-atlas"]
    assert identity == consumer_qualification.PackageIdentity(
        name="distribution-name",
        version="3.4.5rc1",
        summary="A precise summary",
        requires_python=">=3.15,<3.16",
    )


def test_current_openapi_is_compatible_with_committed_baseline() -> None:
    from fastapi.testclient import TestClient
    from tests.test_product_api import StubService

    from global_medicines_atlas.api import create_app

    current = (
        TestClient(create_app(StubService())).get("/api/v1/openapi.json").json()
    )
    assert_openapi_compatible(_baseline(), current)


@pytest.mark.parametrize("mutation", ["path", "method", "identity", "write"])
def test_openapi_compatibility_fails_closed(mutation: str) -> None:
    baseline = _baseline()
    current = copy.deepcopy(baseline)
    path = next(iter(baseline["paths"]))
    if mutation == "path":
        del current["paths"][path]
    elif mutation == "method":
        method = next(
            key for key in baseline["paths"][path] if key in {"get", "head"}
        )
        del current["paths"][path][method]
    elif mutation == "identity":
        method = next(
            key for key in baseline["paths"][path] if key in {"get", "head"}
        )
        current["paths"][path][method]["operationId"] = "breaking_change"
    else:
        current["paths"][path]["post"] = {"operationId": "forbidden"}
    with pytest.raises(CompatibilityError):
        assert_openapi_compatible(baseline, current)


@pytest.mark.parametrize(
    ("baseline_paths", "current_paths"),
    [
        ([], {}),
        ({}, []),
        ({"/api/v1/concepts": []}, {"/api/v1/concepts": {}}),
        ({"/api/v1/concepts": {}}, {"/api/v1/concepts": []}),
    ],
)
def test_openapi_compatibility_rejects_non_object_contract_shapes(
    baseline_paths: object,
    current_paths: object,
) -> None:
    with pytest.raises(CompatibilityError, match=r"must be (?:an )?object"):
        assert_openapi_compatible(
            {"paths": baseline_paths},
            {"paths": current_paths},
        )


def test_openapi_compatibility_accepts_additive_read_only_contract() -> None:
    baseline = {
        "paths": {
            "/z": {
                "get": {"operationId": "get_z"},
                "parameters": [],
            }
        }
    }
    current = {
        "paths": {
            "/z": {
                "get": {"operationId": "get_z"},
                "head": {"operationId": "head_z"},
                "parameters": [{"name": "trace"}],
            },
            "/new": {"options": {"operationId": "options_new"}},
        }
    }

    assert assert_openapi_compatible(baseline, current) is None


def test_openapi_compatibility_reports_sorted_removed_paths() -> None:
    baseline = {"paths": {"/z": {}, "/a": {}, "/kept": {}}}
    current = {"paths": {"/kept": {}}}

    with pytest.raises(CompatibilityError) as exc_info:
        assert_openapi_compatible(baseline, current)

    assert str(exc_info.value) == "public OpenAPI paths removed: ['/a', '/z']"


@pytest.mark.parametrize("invalid_side", ["baseline", "current"])
def test_openapi_compatibility_reports_exact_invalid_path_item(
    invalid_side: str,
) -> None:
    baseline: dict[str, object] = {"paths": {"/items": {}}}
    current: dict[str, object] = {"paths": {"/items": {}}}
    target = baseline if invalid_side == "baseline" else current
    target["paths"]["/items"] = []  # type: ignore[index]

    with pytest.raises(CompatibilityError) as exc_info:
        assert_openapi_compatible(baseline, current)

    assert str(exc_info.value) == (
        "OpenAPI path item must be an object: /items"
    )


def test_openapi_compatibility_reports_sorted_removed_read_methods() -> None:
    baseline = {
        "paths": {
            "/items": {
                "options": {"operationId": "options_items"},
                "get": {"operationId": "get_items"},
                "head": {"operationId": "head_items"},
            }
        }
    }
    current = {"paths": {"/items": {}}}

    with pytest.raises(CompatibilityError) as exc_info:
        assert_openapi_compatible(baseline, current)

    assert str(exc_info.value) == (
        "public OpenAPI methods removed from /items: ['get', 'head', 'options']"
    )


def test_openapi_compatibility_reports_sorted_forbidden_mutations() -> None:
    baseline = {"paths": {"/items": {}}}
    current = {
        "paths": {
            "/items": {
                "put": {},
                "post": {},
                "patch": {},
                "delete": {},
            }
        }
    }

    with pytest.raises(CompatibilityError) as exc_info:
        assert_openapi_compatible(baseline, current)

    assert str(exc_info.value) == (
        "mutation operations are forbidden on /items: "
        "['delete', 'patch', 'post', 'put']"
    )


@pytest.mark.parametrize(
    ("method", "expected_method"),
    [("get", "GET"), ("head", "HEAD"), ("options", "OPTIONS")],
)
def test_openapi_compatibility_reports_exact_operation_identity_change(
    method: str, expected_method: str
) -> None:
    baseline = {"paths": {"/items": {method: {"operationId": "stable"}}}}
    current = {"paths": {"/items": {method: {"operationId": "changed"}}}}

    with pytest.raises(CompatibilityError) as exc_info:
        assert_openapi_compatible(baseline, current)

    assert str(exc_info.value) == (
        f"operation identity changed for {expected_method} /items"
    )


def test_openapi_compatibility_accepts_matching_absent_operation_ids() -> None:
    contract = {"paths": {"/items": {"get": {"description": "read"}}}}

    assert assert_openapi_compatible(contract, copy.deepcopy(contract)) is None
