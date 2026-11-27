# ASF Courses

**Ship skills, not slides.**

A starter learning management system monorepo — course catalog, builder, enrollments, and progress tracking.

## Stack

| Layer | Tech | Port |
|-------|------|------|
| Frontend | React 19 + TypeScript + Rsbuild | 3000 |
| LMS API | Rust (Axum) + SQLite | 3867 |
| Content API | Python (FastAPI) | 3868 |

## Quick start

### Prerequisites

- Node.js 20+
- Rust toolchain (`cargo`)
- Python 3.11+

### Install & run

```bash
# Frontend
npm install
npm run dev:web

# LMS API (separate terminal)
npm run dev:api

# Content processing stubs (separate terminal)
cd apps/content
python3 -m venv .venv && source .venv/bin/activate   # or: pip install -r requirements.txt --user
pip install -r requirements.txt
PYTHONPATH=. uvicorn app.main:app --reload --port 3868
```


Open [http://localhost:3000](http://localhost:3000). The web app proxies `/api` to the Rust service on port 3867.

## Features

- **Course catalog** — browse seeded and user-created courses
- **Course detail** — modules, lessons, markdown bodies, progress
- **Course builder** — create courses, add modules and lessons
- **Enrollments** — local/demo enrollment list
- **Progress** — per-course completion display

## API (Rust, `:3867`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET/POST | `/api/courses` | List / create courses |
| GET/PUT/DELETE | `/api/courses/:id` | Course detail / update / delete |
| POST | `/api/courses/:id/modules` | Add module |
| GET/POST | `/api/lessons` | List / create lessons |
| GET/POST | `/api/enrollments` | List / create enrollments |

## Content API (Python, `:3868`)

Stub endpoints for markdown validation, outline extraction, and lesson summarization — ready to wire to real processors.

## License

MIT
