"""The MBS-utilisation rights approval is exact-scope and fail-closed."""

from __future__ import annotations

import copy
import hashlib
import json
from datetime import datetime
from pathlib import Path
from typing import Any

import pytest
from jsonschema import Draft202012Validator, FormatChecker

from global_medicines_atlas.archive_safety import DEFAULT_ARCHIVE_POLICY
from global_medicines_atlas.bronze_admission import (
    BronzeAdmissionRecord,
    BronzeAdmissionState,
)
from global_medicines_atlas.mbs_utilisation_rights_append import (
    validate_rights_append,
)
from global_medicines_atlas.receipts import (
    AcquisitionEvent,
    acquisition_event_id_for,
)

ROOT = Path(__file__).resolve().parents[1]
DECISION_PATH = (
    "quality/qualifications/"
    "australian-mbs-utilisation-exact-scope-rights-decision-20261004.json"
)
REGISTER_PATH = (
    "quality/qualifications/"
    "australian-m112-additional-deferred-source-candidates-20261004.json"
)
RECONCILIATION_PATH = (
    "quality/qualifications/"
    "australian-m112-utilisation-rights-reconciliation-20261004.json"
)
JOIN_PATH = (
    "quality/qualifications/"
    "australian-m112-receipt-sidecar-join-audit-20260930.json"
)


def _read(path: str) -> dict[str, Any]:
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def test_rights_decision_binds_all_and_only_the_14_joined_objects() -> None:
    decision = _read(DECISION_PATH)
    register = _read(REGISTER_PATH)
    joins = _read(JOIN_PATH)
    dataset = next(
        row
        for row in joins["datasets"]
        if row["dataset"] == decision["scope"]["dataset"]
    )
    objects = dataset["joined_objects"]

    assert decision["decision_authority"] == "sole maintainer"
    assert decision["scope"]["revision"] == dataset["revision"]
    assert decision["scope"]["manifest_sha256"] == dataset["manifest_sha256"]
    assert decision["scope"]["candidate_paths"] == len(objects) == 14
    assert decision["scope"]["source_id_counts"] == dataset["source_id_counts"]
    assert set(decision["scope"]["authorization_allowed_source_ids"]) == {
        "au-data-gov-mbs-demographics",
        "au-data-gov-mbs-group",
        "au-health-medicare-statistics",
    }
    assert decision["scope"][
        "authorized_source_ids_without_objects_in_scope"
    ] == ["au-health-medicare-statistics"]
    assert all(
        item["authorization_scope_match"]
        and item["path_matches_manifest"]
        and item["source_id_matches_manifest"]
        and item["category_matches_manifest"]
        and item["sha256_matches_manifest"]
        and item["byte_count_matches_manifest"]
        for item in objects
    )
    assert all(not item["rights_state_field_present"] for item in objects)

    sources = {item["source_id"] for item in objects}
    evidence_sources = {
        item["source_id"]
        for item in decision["official_evidence"]
        if "source_id" in item
    }
    assert evidence_sources == sources
    assert all(
        item["license"] == "Creative Commons Attribution 3.0 Australia"
        and item["metadata_response_sha256"]
        for item in decision["official_evidence"]
        if "source_id" in item
    )
    assert decision["disposition"]["redistribute"] == "permitted"
    assert decision["separate_open_gates"]["v4_admission"] is False
    assert decision["separate_open_gates"]["m112_federation_accepted"] is False
    assert (
        decision["separate_open_gates"][
            "approved_candidate_denominator_changed"
        ]
        is False
    )

    group = next(
        row
        for row in register["additional_deferred_sources"]
        if row["group_id"] == "au-mbs-utilisation-rights-ledger"
    )
    assert group["candidate_paths"] == 14
    reconciliation = _read(RECONCILIATION_PATH)
    assert reconciliation["supersedes"]["path"] == REGISTER_PATH
    assert (
        reconciliation["supersedes"]["sha256"]
        == hashlib.sha256((ROOT / REGISTER_PATH).read_bytes()).hexdigest()
    )
    assert reconciliation["rights_decision"]["path"] == DECISION_PATH
    assert (
        reconciliation["rights_decision"]["sha256"]
        == hashlib.sha256((ROOT / DECISION_PATH).read_bytes()).hexdigest()
    )
    disposition = reconciliation["current_disposition"]
    assert disposition["candidate_paths"] == 14
    assert disposition["rights_state"].startswith("maintainer-approved")
    assert "B1_B2_lineage" in disposition["lineage_state"]
    assert disposition["v4_admission"] is False
    assert disposition["consumer_canaries"] is False
    assert disposition["m112_federation_accepted"] is False
    assert disposition["candidate_denominator_changed"] is False


def test_prepared_object_rights_records_preserve_receipts_and_exact_scope() -> (
    None
):
    path = (
        "quality/qualifications/"
        "australian-mbs-utilisation-object-rights-metadata-20261004.json"
    )
    prepared = _read(path)
    decision = _read(DECISION_PATH)
    dataset = next(
        row
        for row in _read(JOIN_PATH)["datasets"]
        if row["dataset"] == decision["scope"]["dataset"]
    )
    for reference, source in [
        ("rights_decision", DECISION_PATH),
        ("receipt_join_audit", JOIN_PATH),
    ]:
        assert prepared[reference]["path"] == source
        assert (
            prepared[reference]["sha256"]
            == hashlib.sha256((ROOT / source).read_bytes()).hexdigest()
        )
    assert prepared["dataset"] == dataset["dataset"]
    assert prepared["source_revision"] == dataset["revision"]
    assert prepared["manifest_sha256"] == dataset["manifest_sha256"]
    records = prepared["records"]
    assert len(records) == len({row["path"] for row in records}) == 14
    assert {row["path"] for row in records} == {
        row["path"] for row in dataset["joined_objects"]
    }
    expected = {row["path"]: row for row in dataset["joined_objects"]}
    for row in records:
        original = expected[row["path"]]
        for field in (
            "source_id",
            "category",
            "sha256",
            "byte_count",
            "receipt_path",
            "receipt_sha256",
        ):
            assert row[field] == original[field]
        assert row["rights_state"] == "maintainer-approved-exact-object"
        assert row["reuse"] == decision["disposition"]
        assert row["approval_record"] == prepared["rights_decision"]
        assert row["recorded_at"] == prepared["recorded_at"]
    assert prepared["status"] == "prepared_not_published"
    assert prepared["historical_receipts_modified"] is False
    assert prepared["complete_b1_b2_lineage"] is False
    assert prepared["v4_admission"] is False
    assert prepared["consumer_canaries"] is False


def test_rights_append_contract_binds_exact_payload_and_preservation() -> None:
    contract = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-rights-append-contract-20261004.json"
    )
    payload_path = (
        "quality/qualifications/"
        "australian-mbs-utilisation-object-rights-metadata-20261004.json"
    )
    payload = (ROOT / payload_path).read_bytes()
    metadata = _read(payload_path)
    digest = hashlib.sha256(payload).hexdigest()
    addition = contract["addition"]
    assert addition == {
        "local_path": payload_path,
        "path": f"metadata/rights/mbs-utilisation/{digest}.json",
        "sha256": digest,
        "byte_count": len(payload),
    }
    assert contract["dataset"] == metadata["dataset"]
    assert contract["source_revision"] == metadata["source_revision"]
    assert (
        contract["expected_parent_revision"]
        == contract["parent_readback"]["revision"]
    )
    assert contract["rights_decision"] == metadata["rights_decision"]
    assert contract["source_manifest_sha256"] == metadata["manifest_sha256"]
    assert contract["status"] == "prepared_not_executed"
    controls = contract["execution_controls"]
    assert controls["origin"] == "github_actions_only"
    assert controls["environment"] == "australian-hf-publication"
    assert controls["exact_reviewed_main_commit_required"] is True
    assert controls["parent_compare_and_swap_required"] is True
    assert controls["durable_intent_before_write"] is True
    assert controls["allowed_operations"] == ["add_exact_metadata_object"]
    assert controls["historical_overwrite_allowed"] is False
    assert controls["raw_source_acquisition_allowed"] is False
    assert contract["verification"]["expected_inventory_delta"] == {
        "added": [addition["path"]],
        "removed": [],
        "modified": [],
    }
    assert (
        contract["verification"]["anonymous_all_object_digest_readback"] is True
    )
    assert contract["verification"]["durable_receipt_before_cleanup"] is True
    assert (
        contract["verification"]["preserve_failed_published_revision"] is True
    )
    assert contract["recovery"]["retry_after_ambiguous_write"] == (
        "read_back_and_reconcile_before_any_new_write"
    )
    assert contract["completion_claims"] == {
        "external_publication_performed": False,
        "complete_b1_b2_lineage": False,
        "v4_admission": False,
        "consumer_canaries": False,
        "m112_federation_accepted": False,
    }


def test_offline_validator_returns_exact_addition_and_preserved_provenance() -> (
    None
):
    contract = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-rights-append-contract-20261004.json"
    )
    payload = (ROOT / contract["addition"]["local_path"]).read_bytes()
    result = validate_rights_append(
        contract,
        payload,
        (ROOT / DECISION_PATH).read_bytes(),
        (ROOT / JOIN_PATH).read_bytes(),
    )
    assert result.payload == payload
    assert result.addition.path == contract["addition"]["path"]
    assert (
        len(result.required_objects) == 29
    )  # 14 raw + 14 receipts + manifest.
    assert result.source_revision == contract["source_revision"]
    # A reviewed new CAS parent must not require rewriting source provenance.
    contract["expected_parent_revision"] = "a" * 40
    contract["parent_readback"]["revision"] = "a" * 40
    advanced = validate_rights_append(
        contract,
        payload,
        (ROOT / DECISION_PATH).read_bytes(),
        (ROOT / JOIN_PATH).read_bytes(),
    )
    assert advanced.parent_revision == "a" * 40
    assert advanced.source_revision == result.source_revision


def test_offline_validator_rejects_scope_and_control_tampering() -> None:
    original = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-rights-append-contract-20261004.json"
    )
    payload = (ROOT / original["addition"]["local_path"]).read_bytes()
    decision = (ROOT / DECISION_PATH).read_bytes()
    joins = (ROOT / JOIN_PATH).read_bytes()
    changes = [
        ("dataset", "other/dataset"),
        ("source_revision", "b" * 40),
        ("schema_version", True),
        ("expected_parent_revision", "main"),
        ("status", "published"),
        ("rights_decision", {"path": DECISION_PATH, "sha256": "0" * 64}),
        ("execution_controls", {}),
        ("verification", {}),
        ("recovery", {}),
        ("completion_claims", {}),
    ]
    for key, value in changes:
        contract = copy.deepcopy(original)
        contract[key] = value
        with pytest.raises(
            (ValueError, TypeError), match=r"contract|CAS|metadata|rights"
        ):
            validate_rights_append(contract, payload, decision, joins)
    for wrong_payload, wrong_decision, wrong_joins in [
        (payload + b" ", decision, joins),
        (payload, decision + b" ", joins),
        (payload, decision, joins + b" "),
        (b"[]", decision, joins),
        (b" " * (1024 * 1024 + 1), decision, joins),
    ]:
        with pytest.raises(
            (ValueError, TypeError), match=r"contract|CAS|metadata|rights"
        ):
            validate_rights_append(
                original, wrong_payload, wrong_decision, wrong_joins
            )
    for mutation in (
        "duplicate",
        "unknown",
        "digest",
        "reuse",
        "approval",
        "top_extra",
        "row_extra",
    ):
        document = json.loads(payload)
        if mutation == "duplicate":
            document["records"][1] = document["records"][0]
        elif mutation == "unknown":
            document["records"][0]["path"] = "raw/unapproved.csv"
        elif mutation == "digest":
            document["records"][0]["sha256"] = "0" * 64
        elif mutation == "reuse":
            document["records"][0]["reuse"] = {}
        elif mutation == "top_extra":
            document["regulatory_approved"] = True
        elif mutation == "row_extra":
            document["records"][0]["later_revisions_authorized"] = True
        else:
            document["records"][0]["approval_record"] = {}
        altered = json.dumps(document).encode()
        contract = copy.deepcopy(original)
        digest = hashlib.sha256(altered).hexdigest()
        path = f"metadata/rights/mbs-utilisation/{digest}.json"
        contract["addition"].update(
            path=path, sha256=digest, byte_count=len(altered)
        )
        contract["verification"]["expected_inventory_delta"]["added"] = [path]
        with pytest.raises(
            (ValueError, TypeError), match=r"contract|CAS|metadata|rights"
        ):
            validate_rights_append(contract, altered, decision, joins)


def test_hosted_rights_publication_preserves_all_existing_objects() -> None:
    receipt = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-rights-publication-receipt-20261004.json"
    )
    contract_ref = receipt["append_contract"]
    assert (
        contract_ref["sha256"]
        == hashlib.sha256(
            (ROOT / contract_ref["path"]).read_bytes()
        ).hexdigest()
    )
    contract = _read(contract_ref["path"])
    assert receipt["payload"] == contract["addition"]
    assert receipt["source_revision"] == contract["source_revision"]
    assert receipt["workflow_conclusion"] == "success"
    events = receipt["hosted_receipts"]
    assert [event["document"]["status"] for event in events] == [
        "intent",
        "cas_acknowledged",
        "anonymously_verified",
        "cleanup_completed",
    ]
    for event in events:
        document = event["document"]
        assert event["author"] == "github-actions[bot]"
        assert (
            event["body_sha256"]
            == hashlib.sha256(
                json.dumps(
                    document, sort_keys=True, separators=(",", ":")
                ).encode()
            ).hexdigest()
        )
        assert document["code_commit"] == receipt["code_commit"]
        assert document["run_url"] == receipt["workflow_run"]
        assert document["authorization"] == receipt["rights_decision"]
    verified = events[2]["document"]
    assert verified["addition"] == {
        key: contract["addition"][key]
        for key in ("path", "byte_count", "sha256")
    }
    before = {row["path"]: row for row in verified["baseline"]}
    after = {row["path"]: row for row in verified["observed"]}
    assert len(before) == 30
    assert len(after) == 31
    assert after == {
        **before,
        verified["addition"]["path"]: verified["addition"],
    }
    assert verified["revision"] == receipt["publication_revision"]
    assert events[3]["document"]["temporary_cache_removed"] is True
    readback = receipt["independent_metadata_readback"]
    assert readback["sha256"] == contract["addition"]["sha256"]
    assert readback["byte_count"] == contract["addition"]["byte_count"]
    assert readback["exact_local_payload_match"] is True
    assert receipt["current_disposition"]["per_object_rights_metadata"] == (
        "published_and_digest_verified"
    )
    for key in (
        "complete_b1_b2_lineage",
        "v4_admission",
        "consumer_canaries",
        "m112_federation_accepted",
        "candidate_denominator_changed",
    ):
        assert receipt["current_disposition"][key] is False
    assert (
        receipt["supersedes"]["sha256"]
        == hashlib.sha256(
            (ROOT / receipt["supersedes"]["path"]).read_bytes()
        ).hexdigest()
    )


def test_acquisition_crosswalk_preserves_all_historical_receipt_identities() -> (
    None
):
    crosswalk = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-acquisition-crosswalk-20261004.json"
    )
    for reference in crosswalk["evidence_inputs"]:
        assert (
            reference["sha256"]
            == hashlib.sha256(
                (ROOT / reference["path"]).read_bytes()
            ).hexdigest()
        )
    publication = _read(crosswalk["evidence_inputs"][0]["path"])
    rights = _read(publication["payload"]["local_path"])
    verified = publication["hosted_receipts"][2]["document"]
    observed = {row["path"]: row for row in verified["observed"]}
    records = crosswalk["records"]
    assert len(records) == len({row["path"] for row in records}) == 14
    assert {row["path"] for row in records} == {
        row["path"] for row in rights["records"]
    }
    assert crosswalk["source_revision"] == publication["source_revision"]
    assert crosswalk["rights_revision"] == publication["publication_revision"]
    for row in records:
        receipt = row["historical_receipt"]
        raw = (ROOT / receipt["local_path"]).read_bytes()
        original = json.loads(raw)
        assert hashlib.sha256(raw).hexdigest() == receipt["sha256"]
        assert len(raw) == receipt["byte_count"]
        assert observed[receipt["archive_path"]]["sha256"] == receipt["sha256"]
        assert original["archive_path"] == row["path"]
        assert original["sha256"] == row["payload_sha256"]
        assert original["byte_count"] == row["byte_count"]
        assert original["source_id"] == row["source_id"]
        assert original["category"] == row["category"]
        acquisition = row["historical_acquisition"]
        assert acquisition["retrieved_at"] == original["retrieved_at"]
        assert acquisition["original_url"] == original["source_url"]
        assert acquisition["final_url"] == original["final_url"]
        assert (
            acquisition["source_native_period_label"]
            == original["period_label"]
        )
        for key in (
            "producer_acquisition_id",
            "source_published_at",
            "source_effective_at",
        ):
            assert acquisition[key] is None
        raw_reference = row["b2_raw_reference"]
        assert raw_reference["sha256"] == observed[row["path"]]["sha256"]
        assert (
            raw_reference["byte_count"] == observed[row["path"]]["byte_count"]
        )
        assert raw_reference["revision"] == crosswalk["source_revision"]
        assert raw_reference["url"].endswith(
            f"/{crosswalk['source_revision']}/{row['path']}"
        )
        pointer = row["rights_record"]["json_pointer"]
        selected = rights["records"][int(pointer.split("/")[-1])]
        assert selected["path"] == row["path"]
        assert selected["sha256"] == row["payload_sha256"]
        assert selected["receipt_sha256"] == receipt["sha256"]
        assert row["rights_record"]["revision"] == crosswalk["rights_revision"]
        assert row["identity_join_complete"] is True
        assert row["native_acquisition_event_selected"] is False
        assert row["native_admission_history_selected"] is False
        assert row["v4_admission"] is False
    assert not any(crosswalk["boundaries"].values())


def test_historical_event_import_preserves_receipt_evidence() -> None:
    crosswalk = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-acquisition-crosswalk-20261004.json"
    )
    imported = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-acquisition-import-20261004.json"
    )
    assert (
        imported["crosswalk_sha256"]
        == hashlib.sha256(
            (ROOT / imported["crosswalk_path"]).read_bytes()
        ).hexdigest()
    )
    assert len(imported["records"]) == len(crosswalk["records"]) == 14
    for row, original in zip(
        imported["records"], crosswalk["records"], strict=True
    ):
        receipt = _read(original["historical_receipt"]["local_path"])
        event_bytes = (ROOT / row["event_path"]).read_bytes()
        event = AcquisitionEvent.model_validate_json(event_bytes)
        assert event_bytes == event.canonical_json()
        assert hashlib.sha256(event_bytes).hexdigest() == row["event_sha256"]
        assert row["historical_receipt"] == original["historical_receipt"]
        assert row["b2_raw_reference"] == original["b2_raw_reference"]
        assert row["rights_record"] == original["rights_record"]
        assert row["producer_acquisition_id"] is None
        assert row["admission_record"] is None
        assert event.acquisition_id == acquisition_event_id_for(
            source_id=receipt["source_id"],
            payload_sha256=receipt["sha256"],
            retrieved_at=datetime.fromisoformat(receipt["retrieved_at"]),
            original_uri=receipt["source_url"],
        )
        assert event.content_id == event.payload_sha256 == receipt["sha256"]
        assert event.source_id == receipt["source_id"]
        assert event.retrieved_at == datetime.fromisoformat(
            receipt["retrieved_at"]
        )
        assert event.source_version is None
        assert event.source_published_at is None
        assert event.source_effective_at is None
        assert event.valid_from is None
        assert event.valid_to is None
        assert event.retrieval is not None
        assert str(event.retrieval.uri) == receipt["source_url"]
        assert event.retrieval.retrieved_at == event.retrieved_at
        assert event.retrieval.http is not None
        assert str(event.retrieval.http.final_uri) == receipt["final_url"]
        assert (
            event.retrieval.http.observed_byte_length == receipt["byte_count"]
        )
        assert event.retrieval.http.http_status is None
        assert event.retrieval.http.acquisition_agent_version is None
    assert len({row["acquisition_id"] for row in imported["records"]}) == 14
    assert not any(imported["boundaries"].values())


def test_lifecycle_reconciliation_does_not_invent_native_records() -> None:
    audit_path = (
        "quality/qualifications/"
        "australian-mbs-utilisation-lifecycle-reconciliation-20261004.json"
    )
    audit = _read(audit_path)
    current_bindings = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-current-contract-bindings.json"
    )
    contract_paths = {
        "source_receipt_contract": "src/global_medicines_atlas/receipts.py",
        "storage_contract": "src/global_medicines_atlas/bronze_storage.py",
    }
    historical_sha256 = hashlib.sha256(
        (ROOT / audit_path).read_bytes()
    ).hexdigest()
    assert historical_sha256 == (
        "b628789a38a83490ce33faa0ab31dbca75bea064e75c6de2eb8182d87927d745"
    )
    assert current_bindings == {
        "schema_id": (
            "global-medicines-atlas."
            "australian-mbs-utilisation-current-contract-bindings"
        ),
        "schema_version": 1,
        "status": "current_software_binding_only",
        "historical_reconciliation": {
            "path": audit_path,
            "sha256": historical_sha256,
        },
        "contracts": {
            name: {
                "path": path,
                "historical_sha256": audit["inputs"][name]["sha256"],
                "current_sha256": hashlib.sha256(
                    (ROOT / path).read_bytes()
                ).hexdigest(),
            }
            for name, path in contract_paths.items()
        },
        "boundaries": {
            "historical_artifacts_modified": False,
            "rights_scope_changed": False,
            "source_payload_bytes_read": False,
            "native_receipts_created": False,
            "admission_performed": False,
            "external_publication_performed": False,
            "m112_federation_accepted": False,
        },
    }
    imported = _read(audit["inputs"]["event_import"]["path"])
    for name, binding in audit["inputs"].items():
        if name in contract_paths:
            assert binding["path"] == contract_paths[name]
        else:
            assert (
                hashlib.sha256(
                    (ROOT / binding["path"]).read_bytes()
                ).hexdigest()
                == (binding["sha256"])
            )
    tree = _read(audit["inputs"]["public_tree"]["path"])
    assert tree["pagination_complete"] is True
    assert tree["revision"] == "87d63977f546dc5cc7c4f5371e37e77a7dfc0ddf"
    hosted = _read(audit["inputs"]["hosted_verification"]["path"])
    verified = next(
        row["document"]
        for row in hosted["hosted_receipts"]
        if row["document"]["status"] == "anonymously_verified"
    )
    assert verified["revision"] == tree["revision"]
    digests = {row["path"]: row for row in verified["observed"]}
    files = {row["path"]: row for row in tree["files"]}
    assert len(files) == 31
    assert len(audit["records"]) == len(imported["records"]) == 14
    for row, event in zip(audit["records"], imported["records"], strict=True):
        assert row["acquisition_id"] == event["acquisition_id"]
        assert row["event_path"] == event["event_path"]
        assert row["raw_reference"] == event["b2_raw_reference"]
        assert (
            files[row["raw_reference"]["path"]]["size"]
            == (row["raw_reference"]["byte_count"])
        )
        observed = digests[row["raw_reference"]["path"]]
        assert observed["sha256"] == row["raw_reference"]["sha256"]
        assert observed["byte_count"] == row["raw_reference"]["byte_count"]
        lfs = files[row["raw_reference"]["path"]].get("lfs")
        if lfs is not None:
            assert lfs["oid"] == row["raw_reference"]["sha256"]
        assert row["source_receipt"] is None
        assert row["payload_storage_receipt"] is None
        assert row["admission_history"] is None
        assert row["source_receipt_gaps"] == [
            "native_source_catalog_identity",
            "pinned_transformation_and_output_evidence",
        ]
        assert row["durable_storage_gaps"] == [
            "geographic_primary_and_independent_replica_identity",
            "replica_version_and_checksum_receipts",
            "rpo_rto_and_inventory_restore_cadences",
        ]
    assert audit["counts"]["immutable_raw_references_reconciled"] == 14
    assert audit["counts"]["native_source_receipts_selected"] == 0
    assert audit["counts"]["native_storage_receipts_selected"] == 0
    assert not any(audit["boundaries"].values())


def test_historical_raw_reference_profile_preserves_exact_evidence() -> None:
    schema = _read("schemas/historical-raw-reference-import-v1.json")
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    manifest = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-raw-reference-import-20261004.json"
    )
    imported = _read(manifest["event_import"]["path"])
    for binding in (manifest["schema"], manifest["event_import"]):
        assert (
            binding["sha256"]
            == hashlib.sha256((ROOT / binding["path"]).read_bytes()).hexdigest()
        )
    assert len(manifest["records"]) == len(imported["records"]) == 14
    for binding, prior in zip(
        manifest["records"], imported["records"], strict=True
    ):
        raw = (ROOT / binding["path"]).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == binding["sha256"]
        record = json.loads(raw)
        validator.validate(record)
        event = AcquisitionEvent.model_validate_json(
            (ROOT / prior["event_path"]).read_bytes()
        )
        sidecar = _read(prior["historical_receipt"]["local_path"])
        assert record["acquisition_event"] == {
            "acquisition_id": prior["acquisition_id"],
            "path": prior["event_path"],
            "sha256": prior["event_sha256"],
        }
        assert record["source"] == {
            "source_id": sidecar["source_id"],
            "category": sidecar["category"],
            "original_uri": sidecar["source_url"],
            "final_uri": sidecar["final_url"],
            "retrieved_at": sidecar["retrieved_at"],
            "period_label": sidecar["period_label"],
        }
        assert record["historical_receipt"] == prior["historical_receipt"]
        assert record["raw_reference"] == prior["b2_raw_reference"]
        assert record["rights_reference"] == prior["rights_record"]
        assert event.content_id == record["raw_reference"]["sha256"]
        assert all(
            value is None for value in record["unknown_evidence"].values()
        )
        assert not any(record["boundaries"].values())
        for field in record["boundaries"]:
            invalid = copy.deepcopy(record)
            invalid["boundaries"][field] = True
            assert not validator.is_valid(invalid)
        for field in record["unknown_evidence"]:
            invalid = copy.deepcopy(record)
            invalid["unknown_evidence"][field] = "invented"
            assert not validator.is_valid(invalid)
        invalid = copy.deepcopy(record)
        invalid["unreviewed_claim"] = True
        assert not validator.is_valid(invalid)


def test_lifecycle_append_contract_pins_exact_bundle_and_controls() -> None:
    contract = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-lifecycle-append-contract-20261004.json"
    )
    payload_bytes = (ROOT / contract["addition"]["local_path"]).read_bytes()
    digest = hashlib.sha256(payload_bytes).hexdigest()
    assert contract["addition"]["sha256"] == digest
    assert contract["addition"]["byte_count"] == len(payload_bytes)
    assert contract["addition"]["path"] == (
        f"metadata/lifecycle/mbs-utilisation/{digest}.json"
    )
    bundle = json.loads(payload_bytes)
    manifest = _read(bundle["inputs"]["raw_reference_import"]["path"])
    assert len(bundle["records"]) == len(manifest["records"]) == 14
    for binding in bundle["inputs"].values():
        assert (
            binding["sha256"]
            == hashlib.sha256((ROOT / binding["path"]).read_bytes()).hexdigest()
        )
    assert bundle["profile_schema"] == _read(bundle["inputs"]["schema"]["path"])
    validator = Draft202012Validator(
        bundle["profile_schema"], format_checker=FormatChecker()
    )
    for row, binding in zip(
        bundle["records"], manifest["records"], strict=True
    ):
        assert row["raw_reference_import"] == _read(binding["path"])
        validator.validate(row["raw_reference_import"])
        event_binding = row["raw_reference_import"]["acquisition_event"]
        event_bytes = (ROOT / event_binding["path"]).read_bytes()
        assert (
            hashlib.sha256(event_bytes).hexdigest() == event_binding["sha256"]
        )
        assert row["acquisition_event"] == json.loads(event_bytes)
        event = AcquisitionEvent.model_validate(row["acquisition_event"])
        assert event.acquisition_id == event_binding["acquisition_id"]
        assert (
            event.content_id
            == row["raw_reference_import"]["raw_reference"]["sha256"]
        )
    assert contract["expected_parent_revision"] == (
        "87d63977f546dc5cc7c4f5371e37e77a7dfc0ddf"
    )
    assert contract["execution_controls"] == {
        "origin": "github_actions_only",
        "environment": "australian-hf-publication",
        "exact_reviewed_main_commit_required": True,
        "parent_compare_and_swap_required": True,
        "durable_intent_before_write": True,
        "allowed_operations": ["add_exact_metadata_object"],
        "historical_overwrite_allowed": False,
        "raw_source_acquisition_allowed": False,
    }
    assert contract["verification"]["expected_inventory_delta"] == {
        "added": [contract["addition"]["path"]],
        "removed": [],
        "modified": [],
    }
    assert (
        contract["verification"]["anonymous_all_object_digest_readback"] is True
    )
    assert contract["verification"]["durable_receipt_before_cleanup"] is True
    assert contract["recovery"]["retry_after_ambiguous_write"] == (
        "read_back_and_reconcile_before_any_new_write"
    )
    assert not any(contract["completion_claims"].values())
    assert not any(bundle["boundaries"].values())


def test_lifecycle_publication_has_complete_preserving_hosted_proof() -> None:
    receipt = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-lifecycle-publication-receipt-20261004.json"
    )
    contract = _read(receipt["contract"]["path"])
    assert (
        hashlib.sha256(
            (ROOT / receipt["contract"]["path"]).read_bytes()
        ).hexdigest()
        == receipt["contract"]["sha256"]
    )
    assert receipt["workflow_conclusion"] == "success"
    events = receipt["hosted_receipts"]
    assert [event["document"]["status"] for event in events] == [
        "intent",
        "cas_acknowledged",
        "anonymously_verified",
        "cleanup_completed",
    ]
    for event in events:
        assert event["author"] == "github-actions[bot]"
        canonical = json.dumps(
            event["document"], sort_keys=True, separators=(",", ":")
        )
        assert (
            hashlib.sha256(canonical.encode()).hexdigest()
            == event["body_sha256"]
        )
        assert event["document"]["code_commit"] == receipt["code_commit"]
        assert event["document"]["run_url"] == receipt["workflow_run"]
        assert event["document"]["authorization"] == contract["rights_decision"]
        assert (
            event["document"]["parent_revision"]
            == contract["expected_parent_revision"]
        )
    verified = events[2]["document"]
    assert verified["revision"] == receipt["publication_revision"]
    before = {row["path"]: row for row in verified["baseline"]}
    after = {row["path"]: row for row in verified["observed"]}
    assert len(before) == 31
    assert len(after) == 32
    assert all(after[path] == row for path, row in before.items())
    assert set(after) - set(before) == {contract["addition"]["path"]}
    assert after[contract["addition"]["path"]] == {
        key: contract["addition"][key]
        for key in ("path", "sha256", "byte_count")
    }
    assert events[3]["document"]["temporary_cache_removed"] is True
    assert events[3]["document"]["receipt_url"] == events[2]["url"]
    assert (
        receipt["independent_metadata_readback"]["exact_local_metadata_match"]
        is True
    )
    assert (
        receipt["independent_metadata_readback"]["sha256"]
        == contract["addition"]["sha256"]
    )
    assert not any(receipt["boundaries"].values())


def test_validation_preflight_keeps_resource_holds_source_specific() -> None:
    preflight = _read(
        "quality/qualifications/"
        "australian-mbs-utilisation-validation-preflight-20261004.json"
    )
    imported = _read(preflight["inputs"]["event_import"]["path"])
    for binding in preflight["inputs"].values():
        assert (
            hashlib.sha256((ROOT / binding["path"]).read_bytes()).hexdigest()
            == binding["sha256"]
        )
    assert (
        preflight["archive_policy"]["max_archive_bytes"]
        == DEFAULT_ARCHIVE_POLICY.max_archive_bytes
    )
    assert len(preflight["records"]) == len(imported["records"]) == 14
    held = []
    for row, original in zip(
        preflight["records"], imported["records"], strict=True
    ):
        assert row["path"] == original["path"]
        assert row["acquisition_id"] == original["acquisition_id"]
        assert row["raw_reference"] == original["b2_raw_reference"]
        oversized = (
            row["path"].endswith((".zip", ".xlsx"))
            and row["raw_reference"]["byte_count"]
            > DEFAULT_ARCHIVE_POLICY.max_archive_bytes
        )
        if oversized:
            held.append(row["path"])
            binding = row["quarantine_decision"]
            decision_bytes = (ROOT / binding["path"]).read_bytes()
            assert (
                hashlib.sha256(decision_bytes).hexdigest() == binding["sha256"]
            )
            decision = BronzeAdmissionRecord.model_validate_json(decision_bytes)
            assert decision.state is BronzeAdmissionState.QUARANTINED
            assert decision.acquisition_id == row["acquisition_id"]
            assert decision.content_id == row["raw_reference"]["sha256"]
            assert decision.reviewer_status == "unreviewed"
            assert decision.supersedes_decision_id is None
            assert decision.reason_codes == (
                "archive_compressed_byte_limit_preflight",
            )
            assert row["validation_dispatch_eligible"] is False
        else:
            assert row["quarantine_decision"] is None
            assert row["validation_dispatch_eligible"] is True
        assert row["payload_validated"] is False
        assert row["processing_accepted"] is False
    assert len(held) == 2
    assert preflight["counts"]["validation_dispatch_eligible"] == 12
    assert not any(preflight["boundaries"].values())


def test_hosted_payload_validation_keeps_each_scope_and_gate_independent() -> (
    None
):
    report = _read(
        "quality/qualifications/australian-mbs-utilisation-payload-validation-receipt-20261004.json"
    )
    preflight = _read(report["preflight"]["path"])
    assert (
        hashlib.sha256(
            (ROOT / report["preflight"]["path"]).read_bytes()
        ).hexdigest()
        == report["preflight"]["sha256"]
    )
    rows = {row["path"]: row for row in preflight["records"]}
    observations = report["per_object_receipts"]
    assert len(observations) == len(rows) == 14
    assert report["hosted_run"]["conclusion"] == "success"
    assert report["boundaries"]["m112_denominator"] == 1759
    assert report["boundaries"]["m112_accepted"] is False
    assert report["counts"] == {
        "cohort_objects": 14,
        "downloaded_and_digest_verified": 12,
        "structural_profiles_passed": 10,
        "structural_profiles_not_passed": 2,
        "preflight_resource_holds": 2,
        "unavailable_validation": 0,
        "verified_cache_files_removed": 12,
        "processing_admissions": 0,
    }
    failed_paths = set()
    for receipt in [*observations, report["summary_receipt"]]:
        document = receipt["document"]
        assert receipt["author"] == "github-actions[bot]"
        assert (
            hashlib.sha256(
                json.dumps(
                    document, sort_keys=True, separators=(",", ":")
                ).encode()
            ).hexdigest()
            == receipt["body_sha256"]
        )
        assert document["code_commit"] == report["hosted_run"]["head_sha"]
        assert document["processing_admitted"] is False
    for receipt in observations:
        document = receipt["document"]
        row = rows[document["raw_reference"]["path"]]
        assert document["raw_reference"] == row["raw_reference"]
        assert document["acquisition_id"] == row["acquisition_id"]
        assert document["semantic_validation"] is False
        assert document["quarantine_decision"] == row["quarantine_decision"]
        assert (
            document["result"]["anonymous_digest_verified"]
            is row["validation_dispatch_eligible"]
        )
        if document["status"] == "structure_failed":
            failed_paths.add(document["raw_reference"]["path"])
    assert failed_paths == {
        "raw/mbs/utilisation/demographics/mbs-demographics-2016-qtr1-marchhr.xlsx",
        "raw/mbs/utilisation/demographics/mbs-demographics-2016-qtr2-junehr.xlsx",
    }
    summary = report["summary_receipt"]["document"]["records"]
    assert {row["receipt_url"] for row in summary} == {
        receipt["url"] for receipt in observations
    }
    assert sum(row["cache_removed"] for row in summary) == 12


def test_workbook_diagnostic_receipt_classifies_only_recorded_resource_failures() -> (
    None
):
    report = _read(
        "quality/qualifications/australian-mbs-workbook-diagnostic-receipt-20261005.json"
    )
    binding = report["inputs"]["prior_validation_receipt"]
    assert (
        hashlib.sha256((ROOT / binding["path"]).read_bytes()).hexdigest()
        == binding["sha256"]
    )
    previous = _read(binding["path"])
    failed = {
        receipt["document"]["raw_reference"]["path"]: receipt["document"]
        for receipt in previous["per_object_receipts"]
        if receipt["document"]["status"] == "structure_failed"
    }
    assert len(report["per_object_receipts"]) == len(failed) == 2
    assert report["hosted_run"]["conclusion"] == "success"
    assert (
        report["classification"]["xlsx_total_uncompressed_byte_limit"]
        == 128 * 1024 * 1024
    )
    assert report["classification"]["exact_declared_expanded_bytes"] is None
    assert report["classification"]["actual_expanded_bytes"] is None
    assert (
        report["classification"]["later_package_or_worksheet_checks_completed"]
        is False
    )
    assert report["boundaries"]["source_corruption_established"] is False
    assert report["boundaries"]["archive_limits_relaxed"] is False
    assert report["boundaries"]["m112_accepted"] is False
    for receipt in [*report["per_object_receipts"], report["summary_receipt"]]:
        document = receipt["document"]
        assert (
            hashlib.sha256(
                json.dumps(
                    document, sort_keys=True, separators=(",", ":")
                ).encode()
            ).hexdigest()
            == receipt["body_sha256"]
        )
        assert receipt["author"] == "github-actions[bot]"
        assert document["code_commit"] == report["hosted_run"]["head_sha"]
        assert document["validation_mode"] == "failed_workbooks_only"
        assert document["processing_admitted"] is False
    for receipt in report["per_object_receipts"]:
        document = receipt["document"]
        assert (
            document["raw_reference"]
            == failed[document["raw_reference"]["path"]]["raw_reference"]
        )
        assert document["result"]["anonymous_digest_verified"] is True
        assert (
            document["result"]["failure_code"] == "archive_expanded_byte_limit"
        )
    summary = report["summary_receipt"]["document"]["records"]
    assert len(summary) == 2
    assert {row["receipt_url"] for row in summary} == {
        receipt["url"] for receipt in report["per_object_receipts"]
    }
    assert all(row["cache_removed"] for row in summary)
    assert report["counts"]["previously_verified_objects_retested"] == 0
    assert report["counts"]["processing_admissions"] == 0


def test_streaming_receipt_preserves_exact_cohort_and_admission_boundaries():
    report = _read(
        "quality/qualifications/australian-mbs-workbook-streaming-receipt-20261005.json"
    )
    assert report["hosted_run"]["conclusion"] == "success"
    assert (
        report["hosted_run"]["head_sha"]
        == "02026bcc58652a874532f73d194f68bfcc1b6eac"
    )
    for name in ("prior_validation_receipt", "diagnostic_receipt"):
        binding = report["inputs"][name]
        assert (
            hashlib.sha256((ROOT / binding["path"]).read_bytes()).hexdigest()
            == binding["sha256"]
        )
    previous = _read(report["inputs"]["prior_validation_receipt"]["path"])
    failed = {
        r["document"]["raw_reference"]["path"]: r["document"]
        for r in previous["per_object_receipts"]
        if r["document"]["status"] == "structure_failed"
    }
    objects = report["per_object_receipts"]
    assert len(objects) == len(failed) == 2
    assert {r["document"]["raw_reference"]["path"] for r in objects} == set(
        failed
    )
    for receipt in [*objects, report["summary_receipt"]]:
        document = receipt["document"]
        assert (
            hashlib.sha256(
                json.dumps(
                    document, sort_keys=True, separators=(",", ":")
                ).encode()
            ).hexdigest()
            == receipt["body_sha256"]
        )
        assert receipt["author"] == "github-actions[bot]"
        assert document["code_commit"] == report["hosted_run"]["head_sha"]
        assert document["validation_mode"] == "streaming_workbooks"
        assert document["processing_admitted"] is False
    for receipt in objects:
        document = receipt["document"]
        old = failed[document["raw_reference"]["path"]]
        assert document["raw_reference"] == old["raw_reference"]
        assert document["acquisition_id"] == old["acquisition_id"]
        assert document["workflow_run"] == report["hosted_run"]["html_url"]
        assert document["status"] == "structure_verified"
        assert document["result"]["anonymous_digest_verified"] is True
        assert document["semantic_validation"] is False
        checks = document["result"]["checks"]
        assert (
            checks["check_profile"]
            == document["validation_profile"]
            == "mbs-utilisation-streaming-xlsx-v1"
        )
        assert (
            128 * 1024**2
            < checks["expanded_bytes"]
            <= checks["limits"]["expanded_bytes"]
            == 1024**3
        )
        assert checks["worksheet_count"] == 2
        assert checks["xml_element_count"] <= checks["limits"]["xml_elements"]
        assert document["resource_limits"] == {
            **checks["limits"],
            "worker_seconds": 120,
            "worker_memory_bytes": 2 * 1024**3,
        }
    summary = report["summary_receipt"]["document"]["records"]
    assert len(summary) == 2
    assert {row["receipt_url"] for row in summary} == {
        r["url"] for r in objects
    }
    assert all(
        row["cache_removed"] and row["status"] == "structure_verified"
        for row in summary
    )
    assert report["counts"]["current_cohort_structural_profile_passes"] == 12
    assert report["counts"]["unchanged_oversized_zip_holds"] == 2
    assert report["counts"]["previously_verified_objects_retested"] == 0
    assert report["counts"]["processing_admissions"] == 0
    assert report["boundaries"]["default_archive_limits_changed"] is False
    assert report["boundaries"]["source_bytes_locally_acquired"] is False
    assert report["boundaries"]["m112_accepted"] is False
    assert report["boundaries"]["m112_denominator"] == 1759


def test_semantic_requirements_join_exact_resource_metadata_without_admission():
    report = _read(
        "quality/qualifications/australian-mbs-utilisation-semantic-requirements-20261005.json"
    )
    assert report["status"] == "requirements_defined_semantic_run_pending"
    for binding in report["inputs"].values():
        assert (
            hashlib.sha256((ROOT / binding["path"]).read_bytes()).hexdigest()
            == binding["sha256"]
        )
    crosswalk = _read(report["inputs"]["crosswalk"]["path"])
    raw = {row["path"]: row for row in crosswalk["records"]}
    resources = {
        (source["document"]["id"], row["id"]): row
        for source in report["catalogue_metadata_snapshots"]
        for row in source["resources"]
    }
    assert len(report["records"]) == len(raw) == len(resources) == 14
    assert {row["path"] for row in report["records"]} == set(raw)
    for row in report["records"]:
        original = raw[row["path"]]
        assert row["source_id"] == original["source_id"]
        assert row["raw_reference"]["sha256"] == original["payload_sha256"]
        assert row["raw_reference"]["byte_count"] == original["byte_count"]
        assert (
            row["raw_reference"]["revision"]
            == report["source_revision"]
            == crosswalk["source_revision"]
        )
        assert (
            f"/dataset/{row['package_id']}/resource/{row['resource_id']}/"
            in original["historical_acquisition"]["original_url"]
        )
        description = resources[row["package_id"], row["resource_id"]][
            "description"
        ]
        assert (
            hashlib.sha256(description.encode()).hexdigest()
            == row["resource_description_sha256"]
        )
        assert "negative" in description.lower()
        assert "date the service was processed" in description.lower()
        assert row["semantic_state"] == "not_run"
        assert row["processing_admitted"] is False
        assert row["native_table_schema_selected"] is False
        assert row["payload_period_verified"] is False
    assert (
        sum(
            row["structural_state"] == "structure_verified"
            for row in report["records"]
        )
        == 12
    )
    holds = [
        row
        for row in report["records"]
        if not row["hosted_inventory_candidate"]
    ]
    assert len(holds) == 2
    assert all(
        row["next_validation"] == "resource_hold_no_semantic_dispatch"
        for row in holds
    )
    assert (
        report["counts"]["semantic_validations_run"]
        == report["counts"]["processing_admissions"]
        == 0
    )
    assert all(
        value is False
        for key, value in report["boundaries"].items()
        if key != "m112_denominator"
    )
    assert report["boundaries"]["m112_denominator"] == 1759


def test_csv_schema_metadata_preserves_eras_and_returns_no_source_records():
    report = _read(
        "quality/qualifications/australian-mbs-utilisation-semantic-requirements-20261005.json"
    )
    schemas = {
        row["resource_id"]: row
        for row in report["csv_schema_metadata_snapshots"]
    }
    records = [row for row in report["records"] if row["path"].endswith(".csv")]
    assert len(schemas) == len(records) == 4
    assert {row["resource_id"] for row in records} == set(schemas)
    for row in records:
        schema = schemas[row["resource_id"]]
        assert schema["records"] == []
        assert schema["url"].endswith("&limit=0")
        assert schema["archived_header_verified"] is False
        assert schema["catalogue_types_are_coercion_rules"] is False
        assert schema["ckan_id_assumed_source_native"] is False
        fields = {field["id"]: field["type"] for field in schema["fields"]}
        assert fields["_id"] == "int"
        assert "Services" in fields
        assert "Benefit" in fields
        assert "Patients" not in fields
        if "qtr-1" in row["path"] or "qtr-2" in row["path"]:
            assert fields["MonthofProcessing"] == "text"
            assert fields["ItemNumber"] == fields["Services"] == "numeric"
            assert "Month of Processing" not in fields
        else:
            assert (
                fields["Month of Processing"]
                == fields["Item Number"]
                == fields["Services"]
                == "text"
            )
            if row["source_id"] == "au-data-gov-mbs-group":
                assert "Group" in fields
                assert "Sub-Group" in fields
        assert row["next_validation"] == "exact_csv_native_header_inventory"
    assert report["counts"]["source_records_returned"] == 0


def test_semantic_period_requirements_keep_unlike_source_scopes_separate():
    report = _read(
        "quality/qualifications/australian-mbs-utilisation-semantic-requirements-20261005.json"
    )
    resources = {
        row["id"]: row
        for source in report["catalogue_metadata_snapshots"]
        for row in source["resources"]
    }
    records = {Path(row["path"]).name: row for row in report["records"]}
    may = resources[
        records["mbs-demographics-2016-qtr-2-may.csv"]["resource_id"]
    ]["description"]
    june = resources[
        records["mbs-demographics-2016-qtr2-junehr.xlsx"]["resource_id"]
    ]["description"]
    assert "31 May 2016" in may
    assert "1 April to 30 June 2016" in june
    historical = resources[
        records["mbs-demographics-historical-2013-2015.zip"]["resource_id"]
    ]["description"]
    assert "1993-2015" in historical
    rules = {row["id"]: row for row in report["requirements"]}
    assert len(rules) == 12
    assert "negative" in rules["signed_numeric_measures"]["boundary"].lower()
    assert "May" in rules["period_comparability"]["boundary"]
    assert all(
        rule["implementation_status"] == "not_implemented"
        for rule in rules.values()
    )
