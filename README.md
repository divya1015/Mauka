# MAUKA

> *Har talent ko ek mauka. Har youth ko ek opportunity.*

Location-based opportunity discovery platform for young people — launching first in **Jaipur, Rajasthan**, designed to scale across India.

## Architecture

```
Mauka/
├── mobile/      # Flutter mobile app (Android / iOS)
├── backend/     # Node.js + Express REST API (primary backend)
├── dashboard/   # Next.js Admin Dashboard (verification & moderation)
├── python/      # Python supporting service (authorized data ingestion & normalization)
└── docs/        # Architecture, API contracts & setup guides
```

## Core Principles

- **Zero fabricated listings:** Every published opportunity has a traceable source URL and real organizer.
- **Human verification first:** New discoveries go to a pending queue; only admin-approved listings appear in public feeds.
- **Single API gateway:** Both `mobile/` and `dashboard/` communicate exclusively with `backend/` (never directly with MongoDB).
