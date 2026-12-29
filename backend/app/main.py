import json
from typing import Optional
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.database import init_db, get_conn
from app.evaluator import QUESTION_BANK, evaluate_answer, get_questions_for_session

init_db()

app = FastAPI(
    title="Alex — AI Technical Interview & Evaluation Studio",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SessionCreate(BaseModel):
    candidate_name: str = Field(default="Candidate", min_length=1, max_length=80)
    track: str = Field(default="backend")
    difficulty: str = Field(default="all")
    language: str = Field(default="en")
    job_description: str = Field(default="")


class AnswerSubmit(BaseModel):
    question_id: str
    answer_text: str = Field(..., min_length=1)


@app.get("/health")
def health():
    return {"status": "ok", "service": "alex-interview-studio", "tracks": list(QUESTION_BANK.keys())}


@app.get("/api/questions/{track}")
def list_questions(track: str, difficulty: str = "all"):
    if track not in QUESTION_BANK:
        raise HTTPException(status_code=404, detail="Unknown interview track")
    return {"track": track, "questions": get_questions_for_session(track, difficulty)}


@app.post("/api/sessions", status_code=201)
def create_session(payload: SessionCreate):
    track = payload.track if payload.track in QUESTION_BANK else "backend"
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO interview_sessions (candidate_name, track, difficulty, language, job_description)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                payload.candidate_name.strip(),
                track,
                payload.difficulty,
                payload.language,
                payload.job_description,
            ),
        )
        conn.commit()
        session_id = cur.lastrowid

    questions = get_questions_for_session(track, payload.difficulty, payload.job_description)
    return {
        "session_id": session_id,
        "candidate_name": payload.candidate_name.strip(),
        "track": track,
        "difficulty": payload.difficulty,
        "language": payload.language,
        "questions": questions,
    }


@app.post("/api/sessions/{session_id}/answer")
def submit_answer(
    session_id: int,
    payload: AnswerSubmit,
    x_gemini_api_key: Optional[str] = Header(default=""),
):
    with get_conn() as conn:
        session = conn.execute(
            "SELECT * FROM interview_sessions WHERE id = ?", (session_id,)
        ).fetchone()
        if not session:
            raise HTTPException(status_code=404, detail="Interview session not found")

    try:
        result = evaluate_answer(
            payload.question_id,
            payload.answer_text,
            custom_api_key=x_gemini_api_key or "",
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    questions = get_questions_for_session(session["track"])
    q_text = next(
        (q["prompt"] for q in questions if q["id"] == payload.question_id),
        payload.question_id,
    )

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO interview_answers (
                session_id, question_id, question_text, answer_text,
                overall_score, grade, accuracy_score, depth_score, clarity_score,
                edge_cases_score, matched_concepts, missed_concepts, feedback, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                payload.question_id,
                q_text,
                payload.answer_text,
                result["overall_score"],
                result["grade"],
                result["accuracy_score"],
                result["depth_score"],
                result["clarity_score"],
                result["edge_cases_score"],
                json.dumps(result["matched_concepts"]),
                json.dumps(result["missed_concepts"]),
                result["feedback"],
                result["source"],
            ),
        )
        conn.commit()

    return result


@app.get("/api/sessions")
def list_sessions():
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT s.*, COUNT(a.id) AS answer_count, COALESCE(ROUND(AVG(a.overall_score), 1), 0) AS avg_score
            FROM interview_sessions s
            LEFT JOIN interview_answers a ON a.session_id = s.id
            GROUP BY s.id
            ORDER BY s.id DESC
            LIMIT 25
            """
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/api/analytics")
def analytics():
    with get_conn() as conn:
        totals = conn.execute(
            """
            SELECT COUNT(DISTINCT session_id) AS sessions,
                   COUNT(*) AS answers,
                   COALESCE(ROUND(AVG(overall_score), 1), 0) AS avg_score,
                   COALESCE(ROUND(AVG(accuracy_score), 1), 0) AS avg_accuracy,
                   COALESCE(ROUND(AVG(depth_score), 1), 0) AS avg_depth,
                   COALESCE(ROUND(AVG(clarity_score), 1), 0) AS avg_clarity,
                   COALESCE(ROUND(AVG(edge_cases_score), 1), 0) AS avg_edge_cases
            FROM interview_answers
            """
        ).fetchone()
    return dict(totals)
