"""Parent pinning and exact public card reconciliation for MBS appends."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from unittest.mock import MagicMock

import pytest
from scripts import harvest_australian_mbs_schedule


def test_schedule_parent_refreshes_only_reviewed_card(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    module = harvest_australian_mbs_schedule
    sdk = MagicMock()
    public = MagicMock()
    public.dataset_info.return_value = MagicMock(
        private=False, gated=False, sha="a" * 40
    )
    card = tmp_path / "README.md"
    card.write_bytes(b"new card")
    original = {"path": "raw/mbs/example.xml", "bytes": 3, "sha256": "a" * 64}
    manifest = tmp_path / "manifest.json"
    manifest.write_text(
        json.dumps({
            "dataset": module.DATASET,
            "file_count": 2,
            "files": [
                {"path": "README.md", "bytes": 3, "sha256": "b" * 64},
                original,
            ],
        }),
        encoding="utf-8",
    )
    sdk.hf_hub_download.side_effect = [str(manifest), str(card)]
    monkeypatch.setattr(
        module,
        "CARD_TRANSITION",
        ("b" * 64, hashlib.sha256(card.read_bytes()).hexdigest()),
    )
    revision, updated = module.fetch_existing_manifest(
        sdk, public, module.DATASET
    )
    assert revision == "a" * 40
    assert updated["files"] == [
        {
            "path": "README.md",
            "bytes": 8,
            "sha256": hashlib.sha256(b"new card").hexdigest(),
        },
        original,
    ]
    for call in sdk.hf_hub_download.call_args_list:
        assert call.kwargs["revision"] == revision
        assert call.kwargs["token"] is False
    card.write_bytes(b"unexpected")
    sdk.hf_hub_download.side_effect = [str(manifest), str(card)]
    with pytest.raises(ValueError, match="card"):
        module.fetch_existing_manifest(sdk, public, module.DATASET)


def test_schedule_rejects_unreadable_parent_before_append() -> None:
    module = harvest_australian_mbs_schedule
    sdk = MagicMock()
    public = MagicMock()
    public.dataset_info.return_value = MagicMock(
        private=False, gated=False, sha="c" * 40
    )
    sdk.hf_hub_download.side_effect = OSError("manifest unavailable")
    with pytest.raises(OSError, match="manifest unavailable"):
        module.fetch_existing_manifest(sdk, public, module.DATASET)
    public.dataset_info.return_value.private = True
    with pytest.raises(RuntimeError, match="public"):
        module.fetch_existing_manifest(sdk, public, module.DATASET)
