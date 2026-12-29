# Alex v2 — AI Technical Interview & Speaking Studio

> Full-stack end-to-end mock technical interview platform featuring a 4-stage workflow (**Setup -> Live Interview Room -> Executive Report Card -> Session Analytics**), bilingual (`EN` / `日本語`) Web Speech practice, 18 curated questions across 5 domains, a 4-axis engineering rubric evaluator, and FastAPI + SQLite persistence with zero-cost offline fallback.

---

## Architecture & End-to-End Flow

1. **Setup Stage** — Configure Candidate Name, Target Role, Domain Track (`Full Loop`, `Backend`, `Full-Stack`, `System Design`, `AI / ML`, `DSA & Code`), Difficulty, Question Count (`3 | 5 | 8`), Round Timer (`Off | 15m | 30m`), Resume/JD alignment hints, and optional header-only Gemini 2.5 Flash key (`x-goog-api-key`).
2. **Interview Room** — Distraction-free live interview workbench with clickable question stepper, optional countdown timer, pulsing AI Orb, `speechSynthesis` audio playback (`en-US` / `ja-JP`), live voice dictation (`SpeechRecognition`), collapsible hints & prompt code context, dual-tab **Response + Code/Design Scratchpad**, and real-time 4-axis scoring.
3. **Executive Report Card** — Computes hiring verdict (`Strong Hire | Hire | Lean Hire | Needs Practice`), renders a **4-Axis Competency Radar Chart** (`Concept Accuracy`, `Depth & Trade-offs`, `Structure & Clarity`, `Edge Cases & Ops`), builds a targeted **Weak Concepts Study Plan** with one-click `"Practice Weak Topics"` re-drills, displays an expandable Q&A transcript, and exports `.md` or `.json`.
4. **Analytics & History** — Tracks completed and in-progress rounds across FastAPI + SQLite (`GET /api/sessions`, `DELETE /api/sessions/{id}`, `GET /api/analytics`) or client `localStorage` seamlessly when hosted statically.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Lucide Icons, Web Speech API |
| Backend | Python 3.11, FastAPI, SQLite (foreign keys + cascade delete), Pydantic v2, Uvicorn |
| Testing & CI | `pytest`, `Vitest`, `@testing-library/react`, `ESLint`, GitHub Actions |
| Containers | Docker & `docker-compose.yml` |

---

## Backend API Endpoints

- `GET /health` — Service health, supported tracks, and question bank count
- `GET /api/questions?track=&difficulty=` — Query curated prompt catalog
- `POST /api/sessions` — Create tailored interview session in SQLite
- `POST /api/sessions/{session_id}/answer` — Evaluate answer + `code_notes` with upsert persistence
- `POST /api/sessions/{session_id}/complete` — Finalize session & return 4-axis verdict report card
- `GET /api/sessions` / `GET /api/sessions/{session_id}` / `DELETE /api/sessions/{session_id}` — Session history & CRUD
- `GET /api/analytics` — Longitudinal aggregate metrics across evaluated answers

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

### Run Automated Verification
```bash
# Backend
cd backend && python -m pytest tests/ -v

# Frontend
cd frontend && npm run lint && npm test && npm run build
```
