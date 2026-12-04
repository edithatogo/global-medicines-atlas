"""Frontier experiments cannot begin from speculative prerequisites."""

import copy
import hashlib
import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from global_medicines_atlas.frontier_experiment_matrix import (
    FrontierExperimentMatrix,
    verify_imported_evidence,
)

ROOT = Path(__file__).resolve().parents[1]
MATRIX = ROOT / "quality/qualifications/frontier-experiment-matrix.json"
REVIEWED_MATRIX = (
    ROOT
    / "quality/qualifications/frontier-experiment-matrix-reviewed-20261114.json"
)


def document():
    return json.loads(MATRIX.read_text())


def test_checked_in_matrix_is_complete_bounded_and_inert() -> None:
    matrix = FrontierExperimentMatrix.model_validate(document())
    verify_imported_evidence(matrix, ROOT)
    assert {item.size.value for item in matrix.workloads} == {
        "tiny",
        "medium",
        "large",
    }
    assert not any(item.experiment_started for item in matrix.experiments)
    assert not any(
        item.production_dependency_adopted for item in matrix.experiments
    )
    assert not any(
        item.technology_promotion_claimed for item in matrix.experiments
    )


def test_checked_in_dispositions_match_the_review_receipt() -> None:
    matrix = FrontierExperimentMatrix.model_validate(document())
    receipt_path = ROOT / (
        "quality/qualifications/frontier-experiment-disposition-20261114-opentelemetry.json"
    )
    receipt = json.loads(receipt_path.read_text())
    receipt_rows = {
        item["experiment_id"]: item["disposition"]
        for item in receipt["dispositions"]
    }
    matrix_rows = {
        item.experiment_id: item.disposition.value
        for item in matrix.experiments
    }

    assert {
        experiment_id: receipt_rows[experiment_id]
        for experiment_id in matrix_rows
    } == matrix_rows
    assert receipt_rows["semantic_candidate_retrieval"] == "defer"
    assert (
        receipt["matcher_calibration"]["reviewed_cross_jurisdiction_pair_count"]
        == 0
    )
    assert receipt["matcher_calibration"]["confidence_emitted"] is False
    assert receipt["matcher_calibration"]["threshold_selected"] is False
    assert (
        receipt["matcher_calibration"][
            "product_requirement_m072_qualified_by_this_receipt"
        ]
        is False
    )
    assert receipt["screening"]["exhaustive_screening"] is False
    assert (
        receipt["screening"]["rights_instruments_independently_reviewed"]
        is False
    )
    assert receipt["source_boundary"]["sources_added_or_acquired"] is False
    assert receipt["source_boundary"]["production_authority_promoted"] is False
    for item in receipt["reviewed_inputs"]:
        source = (
            REVIEWED_MATRIX
            if item["path"] == MATRIX.relative_to(ROOT).as_posix()
            else ROOT / item["path"]
        )
        assert hashlib.sha256(source.read_bytes()).hexdigest() == item["sha256"]

    # The live matrix advances only the datahouse lock binding.  The dated
    # review remains tied to the exact matrix that was actually reviewed.
    reviewed = json.loads(REVIEWED_MATRIX.read_text())
    current = document()
    datahouse_path = "quality/qualifications/datahouse-experiment-matrix.json"
    reviewed_binding = next(
        item
        for item in reviewed["imported_evidence"]
        if item["path"] == datahouse_path
    )
    current_binding = next(
        item
        for item in current["imported_evidence"]
        if item["path"] == datahouse_path
    )
    assert (
        current_binding["sha256"]
        == hashlib.sha256((ROOT / datahouse_path).read_bytes()).hexdigest()
    )
    current_binding["sha256"] = reviewed_binding["sha256"]
    assert current == reviewed


def test_matrix_records_preview_dispositions_without_promotion() -> None:
    raw = document()
    for experiment_id in (
        "iceberg_catalogue",
        "batch_attestation",
        "graph_semantic_projection",
    ):
        row = next(
            item
            for item in raw["experiments"]
            if item["experiment_id"] == experiment_id
        )
        row["disposition"] = "retain-preview"

    matrix = FrontierExperimentMatrix.model_validate(raw)

    retained = {
        item.experiment_id
        for item in matrix.experiments
        if item.disposition.value == "retain-preview"
    }
    assert retained == {
        "iceberg_catalogue",
        "batch_attestation",
        "graph_semantic_projection",
    }
    assert not any(
        item.production_dependency_adopted for item in matrix.experiments
    )
    assert not any(
        item.technology_promotion_claimed for item in matrix.experiments
    )


def test_latency_ceiling_is_predeclared_for_each_workload() -> None:
    raw = document()
    for profile, ceiling in zip(
        raw["workloads"],
        (30_000_000_000, 120_000_000_000, 600_000_000_000),
        strict=True,
    ):
        profile["maximum_latency_ns"] = ceiling

    matrix = FrontierExperimentMatrix.model_validate(raw)

    assert [item.maximum_latency_ns for item in matrix.workloads] == [
        30_000_000_000,
        120_000_000_000,
        600_000_000_000,
    ]


def test_matrix_rejects_latency_ceiling_drift() -> None:
    raw = document()
    raw["workloads"][0]["maximum_latency_ns"] += 1

    with pytest.raises(ValidationError, match="versioned profile"):
        FrontierExperimentMatrix.model_validate(raw)


def test_remote_query_experiment_remains_bound_to_tiny_profile() -> None:
    raw = document()
    remote_query = next(
        item
        for item in raw["experiments"]
        if item["experiment_id"] == "remote_query_streaming"
    )
    remote_query["profile"] = "medium"

    with pytest.raises(ValidationError, match="versioned tiny profile"):
        FrontierExperimentMatrix.model_validate(raw)


@pytest.mark.parametrize("field", ["revision", "path", "sha256"])
def test_partial_public_identity_fails(field: str) -> None:
    raw = document()
    raw["experiments"][0]["public_object"] = {
        "dataset": "edithatogo/australian-pbs-source-archive",
        field: "a" * (40 if field == "revision" else 64)
        if field != "path"
        else "x",
        "anonymously_verified": False,
    }
    with pytest.raises(ValidationError, match="identity must be complete"):
        FrontierExperimentMatrix.model_validate(raw)


def test_anonymous_verification_requires_exact_identity() -> None:
    raw = document()
    raw["experiments"][0]["public_object"] = {
        "dataset": "edithatogo/australian-pbs-source-archive",
        "anonymously_verified": True,
    }
    with pytest.raises(ValidationError, match="requires exact identity"):
        FrontierExperimentMatrix.model_validate(raw)


def test_unmet_or_unverified_prerequisites_block_start() -> None:
    raw = document()
    row = raw["experiments"][0]
    row["experiment_started"] = True
    row["prerequisite_evidence"]["exact_public_object"] = False
    with pytest.raises(ValidationError, match="without complete prerequisites"):
        FrontierExperimentMatrix.model_validate(raw)

    row["prerequisite_evidence"] = {
        "exact_public_object": True,
        "anonymous_digest": True,
        "request_instrumentation": True,
    }
    row["public_object"] = {
        "dataset": "edithatogo/australian-pbs-source-archive",
        "revision": "a" * 40,
        "path": "bronze/example.parquet",
        "sha256": "b" * 64,
        "anonymously_verified": False,
    }
    with pytest.raises(ValidationError, match="without complete prerequisites"):
        FrontierExperimentMatrix.model_validate(raw)


def test_missing_prerequisite_key_blocks_start() -> None:
    raw = document()
    row = raw["experiments"][0]
    row["prerequisite_evidence"].pop("anonymous_digest")
    with pytest.raises(ValidationError, match="prerequisite denominator"):
        FrontierExperimentMatrix.model_validate(raw)


def test_reused_result_requires_imported_decision() -> None:
    raw = document()
    reused = raw["experiments"][0]
    reused["disposition"] = "reused"
    reused["reused_evidence"] = []
    with pytest.raises(ValidationError, match="requires imported evidence"):
        FrontierExperimentMatrix.model_validate(raw)


def test_retained_preview_requires_imported_evidence() -> None:
    raw = document()
    preview = raw["experiments"][0]
    preview["disposition"] = "retain-preview"
    preview["reused_evidence"] = []

    with pytest.raises(
        ValidationError, match="retained experiment requires imported evidence"
    ):
        FrontierExperimentMatrix.model_validate(raw)


def test_matrix_rejects_unimported_or_changed_evidence(tmp_path: Path) -> None:
    raw = document()
    raw["experiments"][0]["reused_evidence"] = [
        "quality/qualifications/other.json"
    ]
    with pytest.raises(ValidationError, match="unimported"):
        FrontierExperimentMatrix.model_validate(raw)

    matrix = FrontierExperimentMatrix.model_validate(document())
    for item in matrix.imported_evidence:
        target = tmp_path / item.path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes((ROOT / item.path).read_bytes())
    first = tmp_path / matrix.imported_evidence[0].path
    first.write_bytes(first.read_bytes() + b"\n")
    with pytest.raises(ValueError, match="digest mismatch"):
        verify_imported_evidence(matrix, tmp_path)


def test_imported_evidence_requires_every_file(tmp_path: Path) -> None:
    matrix = FrontierExperimentMatrix.model_validate(document())
    with pytest.raises(FileNotFoundError):
        verify_imported_evidence(matrix, tmp_path)


def test_profiles_require_ordered_unique_bounds() -> None:
    raw = document()
    raw["workloads"][1] = copy.deepcopy(raw["workloads"][0])
    with pytest.raises(ValidationError, match="required once"):
        FrontierExperimentMatrix.model_validate(raw)


@pytest.mark.parametrize(
    "dimension",
    [
        "maximum_rows",
        "maximum_source_bytes",
        "maximum_requests",
        "maximum_memory_bytes",
        "maximum_latency_ns",
    ],
)
def test_profiles_require_every_bound_to_strictly_increase(
    dimension: str,
) -> None:
    raw = document()
    raw["workloads"][1][dimension] = raw["workloads"][0][dimension]
    with pytest.raises(ValidationError, match="bounds must increase"):
        FrontierExperimentMatrix.model_validate(raw)


def test_matrix_requires_exact_experiment_family_denominator() -> None:
    raw = document()
    raw["experiments"][0]["experiment_id"] = "invented_experiment"
    with pytest.raises(ValidationError, match="unknown frontier experiment"):
        FrontierExperimentMatrix.model_validate(raw)

    raw = document()
    raw["experiments"][0] = copy.deepcopy(raw["experiments"][1])
    with pytest.raises(ValidationError, match="family denominator"):
        FrontierExperimentMatrix.model_validate(raw)


@pytest.mark.parametrize(
    "field", ["baseline", "threshold", "rights_sensitivity_review"]
)
def test_every_experiment_requires_decision_inputs(field: str) -> None:
    raw = document()
    raw["experiments"][0].pop(field)
    with pytest.raises(ValidationError):
        FrontierExperimentMatrix.model_validate(raw)
