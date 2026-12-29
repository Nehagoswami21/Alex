# Alex — AI Technical Interview & Speaking Studio

> Offline-first bilingual (EN / 日本語) mock technical interviewer featuring a 4-axis engineering rubric evaluator, JD-aware question prioritization, Web Speech voice practice, FastAPI + SQLite backend, and standalone React + Vite studio.

---

## Key Engineering Features

- **4-Axis Engineering Rubric Evaluator** — Scores answers across *Concept Accuracy*, *Depth & Trade-offs*, *Structure & Clarity*, and *Edge Cases & Ops*, listing covered concepts (`✓`), missing concepts (`+`), reference senior answers, and follow-up probes.
- **100% Free Offline Mode + Optional Gemini 2.5 Flash** — Runs zero-cost locally inside the browser or FastAPI backend; optional Gemini key is passed strictly via the `x-goog-api-key` HTTP header (never URL query strings) with explicit `401`/`403`/`429` error recovery.
- **Bilingual Web Speech Studio (`EN` / `日本語`)** — Reads prompts aloud via `speechSynthesis` (`en-US` / `ja-JP`) and supports hands-free voice answers via `SpeechRecognition`.
- **Session Persistence & CI/CD** — SQLite session & analytics storage (`backend/app/database.py`), `localStorage` offline persistence, Docker Compose support, `pytest`, `ESLint`, and `Vitest` in GitHub Actions.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Lucide Icons, Web Speech API |
| Backend | Python 3.11, FastAPI, SQLite, Pydantic v2, Uvicorn |
| Testing & CI | `pytest`, `Vitest`, `@testing-library/react`, `ESLint`, GitHub Actions |
| Containers | Docker & `docker-compose.yml` |

---

## Quick Start

### Backend (FastAPI + SQLite)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

### Run Automated Tests
```bash
# Backend
cd backend && python -m pytest tests/ -v

# Frontend
cd frontend && npm run lint && npm test -- --run && npm run build
```
