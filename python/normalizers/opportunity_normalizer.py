from __future__ import annotations

from datetime import datetime
from typing import Any
from dateutil import parser as date_parser


VALID_CATEGORIES = {
    "talent_creative",
    "competitions",
    "jobs",
    "internships_training",
    "events_experiences",
    "scholarships_programmes",
}

VALID_MODES = {"online", "offline", "hybrid", "not_specified"}


def parse_optional_date(raw: Any) -> str | None:
    """Parse a confirmed date string into ISO-8601; never guess missing dates."""
    if not raw or not isinstance(raw, str):
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    try:
        dt: datetime = date_parser.parse(cleaned)
        return dt.isoformat()
    except (ValueError, OverflowError):
        return None


def normalize_candidate(raw: dict[str, Any]) -> dict[str, Any]:
    """Normalize a raw permitted-source record without inventing missing fields."""
    category = str(raw.get("category", "")).strip()
    mode = str(raw.get("mode", "not_specified")).strip().lower()
    if mode not in VALID_MODES:
        mode = "not_specified"

    city = str(raw.get("city") or "").strip() or "Not specified"
    experience = str(raw.get("experience") or "").strip() or "Not specified"

    return {
        "title": str(raw.get("title") or "").strip(),
        "category": category if category in VALID_CATEGORIES else "",
        "subcategory": str(raw.get("subcategory") or "").strip() or None,
        "description": str(raw.get("description") or "").strip(),
        "organizationName": str(raw.get("organizationName") or raw.get("organization") or "").strip(),
        "sourceUrl": str(raw.get("sourceUrl") or "").strip(),
        "officialApplyUrl": str(raw.get("officialApplyUrl") or "").strip() or None,
        "offlineContactRoute": str(raw.get("offlineContactRoute") or "").strip() or None,
        "city": city,
        "state": str(raw.get("state") or "").strip() or None,
        "mode": mode,
        "experience": experience,
        "eligibility": {
            "summary": str(raw.get("eligibilitySummary") or "").strip() or "Not specified",
        },
        "compensation": {
            "type": "not_specified",
            "text": str(raw.get("compensationText") or "").strip() or "Not specified",
        },
        "fees": {
            "text": str(raw.get("feesText") or "").strip() or "Not specified",
        },
        "startDate": parse_optional_date(raw.get("startDate")),
        "deadline": parse_optional_date(raw.get("deadline")),
        "verificationStatus": "pending",
        "listingStatus": "draft",
    }
