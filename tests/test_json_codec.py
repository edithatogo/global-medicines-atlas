"""Frozen pre-migration bytes and independent JSON contract expectations."""

from __future__ import annotations

import json
import math
import random
import struct
from datetime import UTC, date, datetime, time
from hashlib import sha256
from operator import itemgetter
from pathlib import Path

import pytest

from global_medicines_atlas import json_codec

ROOT = Path(__file__).resolve().parents[1]
GOLDEN = json.loads(
    (ROOT / "tests/fixtures/json-codec-compatibility.json").read_bytes()
)


@pytest.mark.parametrize("fixture", GOLDEN["fixtures"], ids=itemgetter("path"))
def test_repository_fixture_bytes_match_pre_migration_reference(fixture):
    path = ROOT / fixture["path"]
    raw = path.read_bytes()
    assert sha256(raw).hexdigest() == fixture["source_sha256"]
    payloads = raw.splitlines() if path.suffix == ".jsonl" else [raw]
    payloads = [payload for payload in payloads if payload.strip()]
    assert len(payloads) == len(fixture["records"])
    for payload, hashes in zip(payloads, fixture["records"], strict=True):
        value = json_codec.loads(payload)
        assert value == json.loads(payload)
        for option, expected in hashes.items():
            encoded = json_codec.dumps(value, option=int(option))
            assert sha256(encoded).hexdigest() == expected


def test_float_representations_match_pre_migration_reference():
    # Reproducible finite float vectors; the digest was captured independently
    # from the prior serializer before removing that runtime dependency.
    rng = random.Random(20261217)  # ruff: ignore[suspicious-non-cryptographic-random-usage] -- deterministic test vectors
    digest = sha256()
    comparisons = 0
    for _ in range(20000):
        value = struct.unpack("!d", rng.getrandbits(64).to_bytes(8, "big"))[0]
        if not math.isfinite(value):
            continue
        for option in GOLDEN["options"]:
            encoded = json_codec.dumps(value, option=option)
            assert json_codec.loads(encoded) == value
            digest.update(encoded + b"\0")
            comparisons += 1
    assert comparisons == GOLDEN["float_comparisons"]
    assert digest.hexdigest() == GOLDEN["float_digest"]


def test_canonical_keys_dates_unicode_and_layout():
    value = {
        "z": (1.0, 0.000001, "café"),
        "a": {
            "time": datetime(2026, 12, 17, tzinfo=UTC),
            "day": date(2026, 12, 17),
        },
    }
    expected = (
        '{"a":{"day":"2026-12-17","time":"2026-12-17T00:00:00+00:00"},"z":[1.0,1e-6,"café"]}'
    ).encode()
    assert json_codec.dumps(value, option=json_codec.OPT_SORT_KEYS) == expected
    assert (
        json_codec.dumps(
            {"z": [], "a": 1},
            option=json_codec.OPT_SORT_KEYS
            | json_codec.OPT_INDENT_2
            | json_codec.OPT_APPEND_NEWLINE,
        )
        == b'{\n  "a": 1,\n  "z": []\n}\n'
    )


def test_numeric_boundaries_and_repeated_container_values():
    value = [1, 2]
    assert json_codec.dumps([value, value]) == b"[[1,2],[1,2]]"
    assert json_codec.dumps([float("nan"), float("inf")]) == b"[null,null]"
    assert struct.pack(
        "!d", json_codec.loads(b"18446744073709551616")
    ) == struct.pack("!d", float(2**64))
    assert json_codec.loads(bytearray(b'{"a":1}')) == {"a": 1}
    assert json_codec.loads(memoryview(b"[1,2]")) == [1, 2]
    assert json_codec.loads('{"a":1,"a":2}') == {"a": 2}


@pytest.mark.parametrize(
    "value", [{1: "invalid key"}, object(), 2**64, time(12, tzinfo=UTC)]
)
def test_unsupported_serialization_values_fail(value):
    with pytest.raises(TypeError):
        json_codec.dumps(value)


def test_unknown_option_and_circular_container_fail():
    with pytest.raises(TypeError, match="option"):
        json_codec.dumps({}, option=2)
    value = []
    value.append(value)
    with pytest.raises(TypeError, match="circular"):
        json_codec.dumps(value)


@pytest.mark.parametrize("payload", [b"NaN", b"1e400", b"{} trailing", b"[1,"])
def test_invalid_or_nonfinite_json_fails(payload):
    with pytest.raises(json_codec.JSONDecodeError):
        json_codec.loads(payload)
