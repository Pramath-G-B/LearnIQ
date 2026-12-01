# LearnIQ — Computer Networks Mastery & Remediation MVP

LearnIQ is a full-stack educational assessment platform for **Computer Networks**, covering **Congestion Control**, **Flow Control**, and **Networking Basics**. Students answer conceptual questions in their own words and receive rubric-grounded feedback and misconception diagnostics. When gaps or missing points are detected, they complete a targeted follow-up reassessment, and their topic mastery is tracked over time.

## Features

- **Free-text answers**: students explain concepts in their own words instead of picking from multiple choice.
- **Rubric-grounded scoring**: answers are scored against per-question rubrics and reference answers using semantic similarity.
- **Misconception diagnostics**: the AI pipeline tags specific misconceptions and explains what went wrong.
- **Targeted remediation**: when gaps or missing rubric points are found, a follow-up question is generated and linked to the original attempt.
- **Live mastery tracking**: a sidebar shows per-topic mastery that updates as students progress.
- **Summary screen**: a results view wraps up the session.

## Architecture

| Layer | Stack | Location |
|-------|-------|----------|
| Frontend | React 19, Vite, Tailwind CSS v4 | `frontend/` |
| Backend | FastAPI, Uvicorn, Pydantic | `backend/` |
| AI pipeline | Ollama (`embeddinggemma`, `qwen3.5:9b`) | `backend/ai/` |
| Database | PostgreSQL 18 | `db/` |

### Frontend

Provides the welcome screen, a topic/question switcher (`Q1`/`Q2` per concept), the answer submission UI, a feedback panel (score, rubric, misconceptions), a follow-up reassessment box, the live mastery sidebar (`MasteryBar`), and the summary screen (`ResultsScreen`).

### Backend

FastAPI with Pydantic schemas (`schemas.py`) and these endpoints:

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/session` | Load the session (concepts and questions) |
| `POST` | `/evaluate` | Evaluate an answer or a follow-up reassessment |
| `GET` | `/progress` | Fetch learner progress and mastery |

### AI Evaluation Pipeline

Runs locally via Ollama, so no data leaves your machine:

- **`embeddinggemma`**: semantic similarity and rubric scoring.
- **`qwen3.5:9b`**: misconception tagging, explanations, and follow-up question generation.

### Database

PostgreSQL stores:

- `concepts`: topics and their mastery scores
- `questions`: prompts with rubrics and reference answers
- `attempts`: student answers, including `parent_attempt_id` and `is_reassessment` to link remediation attempts to the originals

## Project Structure

```text
learniq/
├── backend/          # FastAPI app, schemas, and Ollama evaluation/remediation pipeline
├── db/               # PostgreSQL schema and seed data
├── frontend/         # React + Vite + Tailwind v4 UI and Playwright E2E tests
│   └── e2e/          # Browser end-to-end test specs
├── .env.example      # Example backend environment configuration
└── .gitignore        # Excludes secrets, virtualenvs, node_modules, and test artifacts
```

## Prerequisites

- PostgreSQL 18 running locally, with the `learniq` database initialized and seeded
- [Ollama](https://ollama.com) running locally with `qwen3.5:9b` and `embeddinggemma` pulled
- Python 3.11+ with a project virtual environment (`.venv`)
- Node.js 20+ and `npm`

Pull the models if you haven't already:

```bash
ollama pull qwen3.5:9b
ollama pull embeddinggemma
```

## Setup & Running Locally

### 1. Database & Backend (FastAPI + Ollama)

From the project root:

```bash
cp .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL and Ollama settings

source .venv/bin/activate
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

The API is then available at `http://127.0.0.1:8000` (interactive docs at `/docs`).

### 2. Frontend (React + Vite)

In a separate terminal:

```bash
cd frontend
cp .env.example .env.local
# Ensure .env.local sets:
#   VITE_USE_MOCK=false
#   VITE_API_BASE_URL=http://127.0.0.1:8000

npm install
npm run dev
```

Open <http://localhost:5173> in your browser.

## End-to-End Testing (Playwright)

With PostgreSQL, Ollama, FastAPI (`http://127.0.0.1:8000`), and Vite (`http://localhost:5173`) all running:

```bash
cd frontend
npx playwright test --workers=1 --headed
```

> **Note:** `--workers=1` avoids queuing contention on local Ollama inference during multi-test runs.

## Resetting Test Data Before a Demo

To clear test attempts and reset concept mastery scores to `0.0`, run from the project root:

```bash
set -a && source .env && set +a
psql "$DATABASE_URL" -c "TRUNCATE TABLE attempts RESTART IDENTITY; UPDATE concepts SET mastery_score = 0.0;"
```

> **Warning:** this permanently deletes all recorded attempts. Don't run it against data you want to keep.

## Troubleshooting

- **Slow or timing-out evaluations**: confirm Ollama is running and both models are pulled; local inference can be slow on first call while models load.
- **Frontend shows mock data**: check that `VITE_USE_MOCK=false` in `frontend/.env.local`.
- **CORS or connection errors**: verify `VITE_API_BASE_URL` matches the running backend address and port.
- **Database connection failures**: check `DATABASE_URL` in `.env` and that PostgreSQL is running.
