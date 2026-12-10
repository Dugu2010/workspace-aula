# DSir — AI-Powered Programming Education Platform

A full-stack learning platform with interactive lessons, a real in-browser code sandbox,
AI course generation from any handbook/PDF, spaced-repetition flashcards, quizzes,
projects, discussions, leaderboards, achievements, and certificates.

## Stack

- **Backend** — FastAPI + SQLAlchemy (async) + PostgreSQL + Redis, Alembic migrations
- **Frontend** — Next.js 15 (App Router, TypeScript, Tailwind)
- **AI** — local Ollama (`qwen2.5-coder:7b`), multi-provider fallback (Cloudflare/Gemini/OpenAI/Anthropic)
- **Code sandbox** — Pyodide (Python in WebAssembly, loaded from pinned jsDelivr assets) + isolated JS/HTML iframes; optional server-side grading in a resource-limited child process
- **Deploy** — self-hosted (systemd + nginx + cloudflared tunnels), alt. Render/Vercel configs included

## Documentation

| Doc | What it covers |
|-----|----------------|
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | **Production deployment & operations** — services, systemd, nginx, cloudflared, AI setup, sandbox, troubleshooting |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System architecture |
| [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) | Database schema reference |
| [`docs/QA_REPORT.md`](docs/QA_REPORT.md) | Curriculum content, platform fixes, and verification evidence |
| [`backend/README.md`](backend/README.md) | Backend quick start |
| [`frontend/README.md`](frontend/README.md) | Frontend quick start |

## Quick start (local dev)

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # fill in DATABASE_URL, JWT_SECRET_KEY, AI keys
alembic upgrade head
python -m app.seed
python -m app.seed_curriculum              # every course (Python + Accountancy)
python -m app.seed_curriculum --course python
python -m app.seed_curriculum --course accountancy
uvicorn app.main:app --reload --port 8000

# Frontend
cd ../frontend
npm install
cp .env.example .env.local    # set NEXT_PUBLIC_API_URL
npm run dev
```

## Python curriculum

The featured course, **Python Programming: Zero to Job-Ready**, is authored for DSir
and seeded idempotently by `python -m app.seed_curriculum`. It contains 20 modules,
40 substantive lessons, 45 coding/debugging exercises, 20 module assessments
(80 questions), and 12 documented projects (including a capstone). Every exercise's
reference solution is checked by the test suite. Re-running the seeder updates
authored content by stable slugs and never deletes progress, submissions, or accounts.
Its sequence is informed by MIT OCW 6.100L, the official Python Tutorial and
documentation, python.org's beginner resources, and CodeWithHarry's Python handbook;
all lesson prose and exercises are original DSir material.

## CBSE Class 11 Accountancy

The second course, **CBSE Class 11 Accountancy — Full Course**, follows the CBSE
Senior Secondary Accountancy (Code 055) syllabus and the NCERT *Financial
Accounting* textbooks for Class XI. It contains 12 modules and 26 lessons:
theory base, the accounting equation, journal, ledger, subsidiary books, cash
book, bank reconciliation, trial balance and rectification, depreciation,
provisions and reserves, financial statements with adjustments, and
computerised accounting, followed by a project workbook and exam strategy.
There are 28 numerical exercises, 12 module assessments (72 questions) and four
documented projects including a capstone final-accounts project.

Numerical exercises are graded by `app/services/numeric_grader.py`, which parses
a typed answer (currency symbols, Indian comma grouping and workings are
accepted) and compares it with the authored value in `Exercise.answer_spec`.
No learner submission is ever executed. Re-running the seeder updates content
by stable slugs and never deletes progress or submissions.

## Production

The production setup runs `next build` + `next start` under systemd behind nginx,
served publicly through cloudflared tunnels. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
for the full operations guide.

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Student | `demo@dsir.dev` | `Demo@123!` |
| Superadmin | `admin@dsir.dev` | `Admin@123!` |
