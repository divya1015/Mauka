from __future__ import annotations

import html
import re
from typing import Any
import requests

REMOTIVE_PUBLIC_API = "https://remotive.com/api/remote-jobs"


def _strip_html(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def fetch_remotive_jobs(limit: int = 10, timeout: int = 15) -> list[dict[str, Any]]:
    """Fetch real remote job listings from Remotive's official public API."""
    resp = requests.get(REMOTIVE_PUBLIC_API, params={"limit": limit}, timeout=timeout)
    resp.raise_for_status()
    payload = resp.json()
    jobs = payload.get("jobs", [])

    candidates: list[dict[str, Any]] = []
    for job in jobs[:limit]:
        url = str(job.get("url") or "").strip()
        title = str(job.get("title") or "").strip()
        company = str(job.get("company_name") or "").strip()
        desc = _strip_html(str(job.get("description") or ""))[:1500]
        location = str(job.get("candidate_required_location") or "").strip() or "Remote"
        salary = str(job.get("salary") or "").strip() or "Not specified"

        if not (url and title and company and len(desc) >= 10):
            continue

        candidates.append({
            "title": title,
            "category": "jobs",
            "subcategory": "remote",
            "description": desc,
            "organizationName": company,
            "sourceUrl": url,
            "officialApplyUrl": url,
            "city": location,
            "mode": "online",
            "compensationText": salary,
            "feesText": "Free",
        })

    return candidates
