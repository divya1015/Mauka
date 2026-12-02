import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from jobs.ingest_candidates import process_feed_records
from normalizers.opportunity_normalizer import normalize_candidate


def test_normalize_preserves_not_specified_defaults():
    record = normalize_candidate({
        "title": "Jaipur Youth Coding Challenge",
        "category": "competitions",
        "description": "Official coding competition hosted in Jaipur.",
        "organizationName": "Rajasthan Tech Society",
        "sourceUrl": "https://example.org/coding-challenge",
        "officialApplyUrl": "https://example.org/apply",
    })
    assert record["city"] == "Not specified"
    assert record["compensation"]["text"] == "Not specified"
    assert record["fees"]["text"] == "Not specified"
    assert record["verificationStatus"] == "pending"
    assert record["listingStatus"] == "draft"


def test_process_feed_deduplicates_and_rejects_missing_source():
    records = [
        {
            "title": "Jaipur Open Mic",
            "category": "talent_creative",
            "description": "Verified local open mic event in Jaipur.",
            "organizationName": "Jaipur Arts Collective",
            "sourceUrl": "https://example.org/open-mic",
            "officialApplyUrl": "https://example.org/register",
            "city": "Jaipur",
        },
        {
            "title": "Jaipur Open Mic",
            "category": "talent_creative",
            "description": "Duplicate entry.",
            "organizationName": "Jaipur Arts Collective",
            "sourceUrl": "https://example.org/open-mic",
            "officialApplyUrl": "https://example.org/register",
            "city": "Jaipur",
        },
        {
            "title": "Missing Source Listing",
            "category": "jobs",
            "description": "Should be rejected because sourceUrl is missing.",
            "organizationName": "Unknown",
        },
    ]

    result = process_feed_records(records)
    assert len(result["accepted"]) == 1
    assert len(result["rejected"]) == 1
    assert result["duplicates"] == 1
