#!/usr/bin/env python3
"""Governed Australian MBS Schedule harvesting CLI.

Discovers ongoing monthly MBS Online XML releases, Basic Service Description
files, and Relative Value Guide tables, publishing to Hugging Face with
anonymous verification.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib
import json
import os
import re
import sys
from pathlib import Path
from typing import Any, cast

from global_medicines_atlas.australian_harvesting import (
    ALLOWED_MBS_DOMAINS,
    DiscoveredHarvestResource,
    HarvestStageResult,
    build_cumulative_harvest_manifest,
    build_harvest_manifest,
    discover_mbs_schedule_resources_detailed,
    fetch_url_bytes_governed,
    stage_harvest_payload,
    validate_resources_against_contract,
    verify_anonymous_restore,
)

DATASET = "edithatogo/australian-mbs-source-archive"
USER_AGENT = "GlobalMedicinesAtlas-MBSScheduleHarvester/1.0"


def fetch_url_bytes(url: str) -> tuple[bytes, str]:
    return fetch_url_bytes_governed(
        url, allowed_domains=ALLOWED_MBS_DOMAINS, user_agent=USER_AGENT
    )


def fetch_url_text(url: str) -> str:
    content, _final_url = fetch_url_bytes(url)
    return content.decode("utf-8", errors="ignore")


def stage_resources(
    resources: list[DiscoveredHarvestResource], stage_dir: Path
) -> tuple[list[HarvestStageResult], dict[str, Any]]:
    if not resources:
        raise ValueError("Cannot stage empty resources")
    stage_dir.mkdir(parents=True, exist_ok=True)
    stages: list[HarvestStageResult] = []
    for r in resources:
        stage = stage_harvest_payload(
            r,
            stage_dir,
            data_reader=fetch_url_bytes,
            allowed_domains=ALLOWED_MBS_DOMAINS,
        )
        stages.append(stage)

    manifest = build_harvest_manifest(DATASET, stages)
    manifest_path = stage_dir / "manifest.json"
    manifest_path.write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return stages, manifest


def _check_public_repo(info: Any) -> None:
    if info.private or info.gated:
        raise RuntimeError(
            "Existing MBS destination must be anonymously public and non-gated"
        )


# Reviewed README change at dataset revision b925a8a80b0f90db09513e7ce1378045461b05c0.
# It does not grant permission to change a raw file or receipt identity.
CARD_TRANSITION = (
    "8acb63d9c682d3434c92617c48c9e8cd3bfde7736282fd9070e805d3d1c8c7b4",
    "549613b9e76a19d6665180e9775b7097858b7145ce6de7c962be2c2d885c96e2",
)


def fetch_existing_manifest(
    sdk: Any, public_api: Any, dataset: str
) -> tuple[str, dict[str, Any]]:
    """Bind both reads to the public archive that will receive the append."""
    info = public_api.dataset_info(dataset, files_metadata=True)
    _check_public_repo(info)
    parent = info.sha
    if not isinstance(parent, str) or not re.fullmatch(r"[a-f0-9]{40}", parent):
        raise ValueError("MBS archive revision missing")

    def read_at_parent(name: str) -> bytes:
        return Path(
            sdk.hf_hub_download(
                repo_id=dataset,
                repo_type="dataset",
                filename=name,
                revision=parent,
                token=False,
            )
        ).read_bytes()

    manifest: dict[str, Any] = json.loads(read_at_parent("manifest.json"))
    files = manifest["files"]
    if (
        manifest["dataset"] != dataset
        or not files
        or len(files) != manifest["file_count"]
    ):
        raise ValueError("Invalid MBS archive manifest")
    (card,) = (f for f in files if f["path"] == "README.md")
    content = read_at_parent("README.md")
    digest = hashlib.sha256(content).hexdigest()
    if (card["sha256"], digest) == CARD_TRANSITION:
        card.update(sha256=digest, bytes=len(content))
    elif card["sha256"] != digest or card["bytes"] != len(content):
        raise ValueError("Unreviewed MBS dataset card change")
    return parent, manifest


def publish_to_huggingface(
    stages: list[HarvestStageResult],
    manifest: dict[str, Any],
    stage_dir: Path,
    hf_token: str,
) -> tuple[str, dict[str, Any]]:
    if not stages or manifest.get("file_count", 0) <= 0:
        raise ValueError("Cannot publish an empty harvest")

    sdk: Any = importlib.import_module("huggingface_hub")
    api: Any = sdk.HfApi(token=hf_token)
    public_api: Any = sdk.HfApi(token=False)

    parent_commit, existing_manifest = fetch_existing_manifest(
        sdk, public_api, DATASET
    )
    cumulative_manifest = build_cumulative_harvest_manifest(
        DATASET, stages, existing_manifest
    )
    manifest_path = stage_dir / "manifest.json"
    manifest_path.write_text(
        json.dumps(cumulative_manifest, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )

    operations: list[Any] = []
    for s in stages:
        operations.append(
            sdk.CommitOperationAdd(
                path_in_repo=s.resource.archive_path,
                path_or_fileobj=str(s.staged_payload_path),
            )
        )
        receipt_path = (
            s.resource.archive_path.replace("raw/", "bronze/") + ".receipt.json"
        )
        operations.append(
            sdk.CommitOperationAdd(
                path_in_repo=receipt_path,
                path_or_fileobj=str(s.staged_receipt_path),
            )
        )
    operations.append(
        sdk.CommitOperationAdd(
            path_in_repo="manifest.json",
            path_or_fileobj=str(manifest_path),
        )
    )

    commit_res: Any = api.create_commit(
        repo_id=DATASET,
        repo_type="dataset",
        parent_commit=parent_commit,
        commit_message="Harvest ongoing Australian MBS schedule releases and supplements",
        operations=operations,
    )
    published_revision = str(commit_res.oid)

    def anonymous_get(repo: str, filepath: str) -> bytes:
        cached = cast(
            "str",
            sdk.hf_hub_download(
                repo_id=repo,
                repo_type="dataset",
                revision=published_revision,
                filename=filepath,
                token=False,
            ),
        )
        return Path(cached).read_bytes()

    verify_anonymous_restore(
        DATASET, cumulative_manifest, anonymous_downloader=anonymous_get
    )
    return published_revision, cumulative_manifest


def targeted_pages_complete(
    page_attempts: list[dict[str, object]], exact_release_pages: list[str]
) -> bool | None:
    """Return whether every requested page yielded at least one MBS XML file."""
    if not exact_release_pages:
        return None
    targeted = {
        str(attempt["page"]): attempt
        for attempt in page_attempts
        if attempt["page"] in exact_release_pages
    }
    if len(targeted) != len(set(exact_release_pages)):
        return False
    for page in set(exact_release_pages):
        conflicts = targeted[page].get("identity_conflict_count", 0)
        if conflicts != 0:
            return False
        count = targeted[page].get("monthly_schedule_xml_count")
        if not isinstance(count, int) or isinstance(count, bool) or count <= 0:
            return False
    return True


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Harvest ongoing Australian MBS schedule releases"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Discover releases without staging",
    )
    parser.add_argument(
        "--stage-dir", type=Path, default=Path("build/harvest/mbs_schedule")
    )
    parser.add_argument(
        "--publish-hosted",
        action="store_true",
        help="Publish staged files to Hugging Face (Actions only)",
    )
    parser.add_argument(
        "--max-releases",
        type=int,
        default=3,
        help="Max monthly releases to probe",
    )
    parser.add_argument(
        "--release-pages",
        default="",
        help="Comma-separated exact official page IDs, e.g. Downloads-250101",
    )
    parser.add_argument(
        "--receipt-output",
        type=Path,
        default=Path("build/mbs-schedule-harvest-receipt.json"),
    )
    args = parser.parse_args()

    contract_path = Path(
        "quality/qualifications/australian-mbs-harvest-publication-authorization.json"
    )
    exact_release_pages = [
        page.strip() for page in args.release_pages.split(",") if page.strip()
    ]
    if args.max_releases == 0 and not exact_release_pages:
        raise ValueError(
            "--max-releases 0 requires at least one --release-pages identifier"
        )
    index_html = ""
    if args.max_releases:
        index_html = fetch_url_text(
            "https://www.mbsonline.gov.au/internet/mbsonline/publishing.nsf/Content/Downloads"
        )
    resources, page_attempts = discover_mbs_schedule_resources_detailed(
        index_html,
        subpage_fetcher=fetch_url_text,
        max_releases=args.max_releases,
        exact_release_pages=exact_release_pages,
    )
    validate_resources_against_contract(contract_path, DATASET, resources)
    print(f"Selected {len(resources)} candidate MBS schedule resources.")
    for attempt in page_attempts:
        print(json.dumps(attempt, sort_keys=True))
    if exact_release_pages and not targeted_pages_complete(
        page_attempts, exact_release_pages
    ):
        raise RuntimeError(
            "Exact MBS release pages must each resolve to an unambiguous XML resource"
        )

    if args.dry_run:
        return 0

    if args.publish_hosted and not os.environ.get("GITHUB_ACTIONS"):
        raise PermissionError(
            "--publish-hosted is permitted only within GitHub Actions runners."
        )

    stages, manifest = stage_resources(resources, args.stage_dir)
    print(
        f"Staged {len(stages)} payloads. Manifest has {manifest['file_count']} objects."
    )

    if not args.publish_hosted:
        return 0

    hf_token = os.environ.get("HF_TOKEN")
    if not hf_token:
        raise ValueError(
            "HF_TOKEN environment variable required for hosted publication"
        )

    revision, final_manifest = publish_to_huggingface(
        stages, manifest, args.stage_dir, hf_token
    )

    receipt_record = {
        "schema_id": "global-medicines-atlas.australian-mbs-schedule-harvest-receipt",
        "dataset": DATASET,
        "revision": revision,
        "workflow_run": os.environ.get("GITHUB_RUN_ID", "local"),
        "workflow_commit": os.environ.get("GITHUB_SHA", "local"),
        "anonymous_digest_verification": "passed",
        "verified_file_count": final_manifest["file_count"],
        "page_attempts": page_attempts,
        "targeted_pages_complete": targeted_pages_complete(
            page_attempts, exact_release_pages
        ),
        "temporary_source_bytes_removed": False,
    }
    args.receipt_output.parent.mkdir(parents=True, exist_ok=True)
    args.receipt_output.write_text(
        json.dumps(receipt_record, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
