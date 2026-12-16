"""Project JSON contract backed by the existing Pydantic Core dependency.

The serializer preserves compact, sorted-key and two-space representations
used by atlas digests. Supported inputs are JSON primitives, tuples and ISO
dates. Historical source bytes and receipts are never rewritten here.
"""

from __future__ import annotations

import math
from datetime import date, datetime, time
from typing import cast

from pydantic import ConfigDict, JsonValue, TypeAdapter
from pydantic_core import from_json

OPT_INDENT_2 = 1
OPT_SORT_KEYS = 32
OPT_APPEND_NEWLINE = 1024
_OPTIONS = OPT_INDENT_2 | OPT_SORT_KEYS | OPT_APPEND_NEWLINE
_MIN_INTEGER = -(2**63)
_MAX_INTEGER = 2**64 - 1
_SERIALIZER = TypeAdapter(object, config=ConfigDict(ser_json_inf_nan="null"))


class JSONDecodeError(ValueError):
    """The input does not satisfy the atlas JSON decoding contract."""


def _primitive(value: object) -> JsonValue:
    if value is None or isinstance(value, (str, bool, float)):
        return value
    if isinstance(value, int):
        if not _MIN_INTEGER <= value <= _MAX_INTEGER:
            raise TypeError("JSON integer exceeds the supported 64-bit range")
        return value
    if isinstance(value, time) and value.tzinfo is not None:
        raise TypeError("JSON time values must not have a timezone")
    if isinstance(value, (datetime, date, time)):
        return value.isoformat()
    raise TypeError(f"Unsupported JSON value: {type(value).__name__}")


def _normalize(
    value: object, *, sort_keys: bool, active: set[int]
) -> JsonValue:
    if not isinstance(value, (dict, list, tuple)):
        return _primitive(value)
    container = cast(
        "dict[object, object] | list[object] | tuple[object, ...]", value
    )
    identity = id(container)
    if identity in active:
        raise TypeError("JSON containers must not contain circular references")
    active.add(identity)
    try:
        if isinstance(container, dict):
            if not all(isinstance(key, str) for key in container):
                raise TypeError("JSON object keys must be strings")
            mapping = cast("dict[str, object]", container)
            keys = sorted(mapping) if sort_keys else mapping
            return {
                key: _normalize(
                    mapping[key], sort_keys=sort_keys, active=active
                )
                for key in keys
            }
        return [
            _normalize(item, sort_keys=sort_keys, active=active)
            for item in container
        ]
    finally:
        active.remove(identity)


def dumps(value: object, *, option: int = 0) -> bytes:
    """Encode supported values without changing canonical float or key bytes."""
    if option & ~_OPTIONS:
        raise TypeError("Unsupported JSON serialization option")
    normalized = _normalize(
        value, sort_keys=bool(option & OPT_SORT_KEYS), active=set()
    )
    encoded = _SERIALIZER.dump_json(
        normalized, indent=2 if option & OPT_INDENT_2 else None
    )
    return encoded + b"\n" if option & OPT_APPEND_NEWLINE else encoded


def _decoded(value: JsonValue) -> JsonValue:
    if isinstance(value, dict):
        return {key: _decoded(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_decoded(item) for item in value]
    if isinstance(value, int) and not _MIN_INTEGER <= value <= _MAX_INTEGER:
        value = float(value)
    if isinstance(value, float) and not math.isfinite(value):
        raise JSONDecodeError("JSON numbers must be finite")
    return value


def loads(payload: str | bytes | bytearray | memoryview) -> JsonValue:
    """Decode complete JSON, retaining the established large-integer behavior."""
    source = payload.tobytes() if isinstance(payload, memoryview) else payload
    try:
        return _decoded(
            cast("JsonValue", from_json(source, allow_inf_nan=False))
        )
    except (ValueError, OverflowError) as error:
        raise JSONDecodeError(str(error)) from error
