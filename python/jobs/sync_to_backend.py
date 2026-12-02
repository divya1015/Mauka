from __future__ import annotations

import getpass
import logging
import os
import requests

from collectors.public_api_collector import fetch_remotive_jobs
from jobs.ingest_candidates import process_feed_records

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("mauka.sync")


def main() -> None:
    api_base = os.getenv("MAUKA_API_BASE_URL", "http://localhost:5001/api").rstrip("/")
    token = os.getenv("MAUKA_ADMIN_TOKEN", "").strip()

    if not token:
        email = input("Admin email: ").strip()
        password = getpass.getpass("Admin password: ")
        login_res = requests.post(
            f"{api_base}/auth/login",
            json={"email": email, "password": password},
            timeout=15,
        )
        login_res.raise_for_status()
        token = login_res.json()["data"]["token"]

    raw_jobs = fetch_remotive_jobs(limit=10)
    processed = process_feed_records(raw_jobs)
    headers = {"Authorization": f"Bearer {token}"}

    created = 0
    for item in processed["accepted"]:
        payload = {k: v for k, v in item.items() if v is not None and k not in {"verificationStatus", "listingStatus"}}
        res = requests.post(f"{api_base}/admin/opportunities", json=payload, headers=headers, timeout=15)
        if res.status_code == 201:
            created += 1
        else:
            logger.warning("Skipped '%s': %s", item["title"], res.text)

    logger.info("Synced %d real candidate listings into Admin Pending Queue.", created)


if __name__ == "__main__":
    main()
