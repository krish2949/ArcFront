# AWS Route 53 Clone

Functional clone of the AWS Route 53 console built with Next.js (TypeScript), FastAPI, and SQLite. Recreates the Route 53 UI and core workflows without performing real DNS.

## Setup

Requires Python 3.10+ and Node.js 18+.

```bash
# Backend (http://localhost:8000)
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (http://localhost:3000)
cd frontend
npm install
npm run dev
```

Sign in at http://localhost:3000 with Account ID `123456789012`, user `admin`, password `admin123` (seeded automatically in `backend/route53.db`).

- **Docker:** `docker compose up --build`
- **Tests & lint:** `cd backend && pytest` · `cd frontend && npm run lint`

## Architecture

```
Browser ──► Next.js (UI + /api proxy) ──► FastAPI ──► SQLAlchemy ──► SQLite
```

- `backend/app/` — FastAPI app (`main.py`), SQLite/SQLAlchemy setup (`database.py`, `models.py`), validation & zone helpers (`validators.py`, `services.py`, `security.py`), and routers (`routers/auth.py`, `routers/zones.py`, `routers/records.py`).
- `frontend/src/` — Next.js App Router pages (`/login`, `/hosted-zones`, `/hosted-zones/create`, `/hosted-zones/[zoneId](/edit|/records/...)`, mocked placeholders), UI components (`Shell`, `TopNav`, `SideNav`, `ZonesTable`, `RecordsPanel`, `RecordForm`, `Pagination`, modals), and client state (`lib/`).

## Database schema

```
users(id PK, account_id, username, display_name, password_hash)          UNIQUE(account_id, username)
sessions(token PK, user_id FK→users CASCADE, created_at, expires_at)
hosted_zones(id PK "Z…", name IDX, comment, is_private, vpc_region, vpc_id, caller_reference,
             created_by, created_at, updated_at)
hosted_zone_tags(id PK, zone_id FK→hosted_zones CASCADE, key, value)     UNIQUE(zone_id, key)
dns_records(id PK, zone_id FK→hosted_zones CASCADE, name, type, ttl NULL, record_values JSON,
            alias, alias_target, evaluate_target_health, routing_policy, set_identifier,
            weight, failover, region, health_check_id, created_at, updated_at)
            UNIQUE(zone_id, name, type, set_identifier)   INDEX(zone_id, name)
```

## API overview

All routes except login and health require `Authorization: Bearer <token>`.

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/login` | Sign in and return bearer token + user |
| POST | `/api/auth/logout` | Invalidate current session |
| GET | `/api/auth/me` | Current user |
| GET | `/api/hosted-zones` | List/search hosted zones (`search`, `type`, `page`, `page_size`) |
| POST | `/api/hosted-zones` | Create hosted zone |
| GET / PUT / DELETE | `/api/hosted-zones/{id}` | Get, update description/tags, or delete empty zone |
| GET | `/api/hosted-zones/{id}/records` | List/filter records (`search`, `type`, `routing_policy`, `alias`, `page`, `page_size`) |
| POST | `/api/hosted-zones/{id}/records` | Create record |
| GET / PUT / DELETE | `/api/hosted-zones/{id}/records/{rid}` | Get, update, or delete record |
| POST | `/api/hosted-zones/{id}/records/bulk-delete` | Bulk delete records (`{ids: []}`) |
| GET | `/api/health` | Health check |


## DEMO link (Vercel):

https://arc-front-woad.vercel.app/