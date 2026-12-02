from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

from normalizers.opportunity_normalizer import normalize_candidate
from validators.candidate_validator import duplicate_key, validate_candidate

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("mauka.ingest")


def process_feed_records(raw_records: list[dict[str, Any]]) -> dict[str, Any]:
    """Normalize, deduplicate, and validate candidate records without auto-publishing."""
    seen: set[tuple[str, str, str]] = set()
    accepted: list[dict[str, Any]] = []
    rejected: list[dict[str, Any]] = []
    duplicates = 0

    for idx, raw in enumerate(raw_records):
        normalized = normalize_candidate(raw)
        errors = validate_candidate(normalized)
        if errors:
            rejected.append({"index": idx, "errors": errors})
            continue

        key = duplicate_key(normalized)
        if key in seen:
            duplicates += 1
            continue

        seen.add(key)
        accepted.append(normalized)

    logger.info(
        "Processed=%d accepted_pending=%d rejected=%d duplicates=%d",
        len(raw_records),
        len(accepted),
        len(rejected),
        duplicates,
    )
    return {
        "accepted": accepted,
        "rejected": rejected,
        "duplicates": duplicates,
    }


def main(input_path: str) -> None:
    path = Path(input_path)
    if not path.exists():
        raise FileNotFoundError(f"Feed file not found: {path}")

    with path.open("r", encoding="utf-8") as f:
        raw_records = json.load(f)

    if not isinstance(raw_records, list):
        raise ValueError("Input JSON must be a list of candidate objects")

    result = process_feed_records(raw_records)
    print(json.dumps({"summary": {
        "accepted": len(result["accepted"]),
        "rejected": len(result["rejected"]),
        "duplicates": result["duplicates"],
    }}, indent=2))


if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("Usage: python -m jobs.ingest_candidates <path-to-permitted-feed.json>")
        raise SystemExit(1)
    main(sys.argv[1])
