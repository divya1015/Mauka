from __future__ import annotations

from typing import Any


def is_valid_http_url(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    v = value.strip()
    return v.startswith("http://") or v.startswith("https://")


def validate_candidate(candidate: dict[str, Any]) -> list[str]:
    """Return a list of validation errors; empty list means candidate is ready for pending queue."""
    errors: list[str] = []

    if not candidate.get("title") or len(candidate["title"]) < 3:
        errors.append("Missing or too-short title")
    if not candidate.get("category"):
        errors.append("Missing or invalid category")
    if not candidate.get("description") or len(candidate["description"]) < 10:
        errors.append("Missing or too-short description")
    if not candidate.get("organizationName"):
        errors.append("Missing organizationName")
    if not is_valid_http_url(candidate.get("sourceUrl")):
        errors.append("Missing or invalid sourceUrl")

    has_apply = is_valid_http_url(candidate.get("officialApplyUrl"))
    has_offline = bool(candidate.get("offlineContactRoute"))
    if not (has_apply or has_offline):
        errors.append("Must provide officialApplyUrl or offlineContactRoute")

    return errors


def duplicate_key(candidate: dict[str, Any]) -> tuple[str, str, str]:
    """Build an idempotent key for duplicate detection."""
    return (
        candidate.get("title", "").strip().lower(),
        candidate.get("organizationName", "").strip().lower(),
        candidate.get("sourceUrl", "").strip().lower(),
    )
