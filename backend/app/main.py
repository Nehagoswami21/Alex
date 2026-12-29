import json
from typing import Optional
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.database import init_db, get_conn
from app.evaluator import compute_verdict, evaluate_answer, find_question, get_questions_for_session
from app.question_bank import QUESTION_BANK, all_questions

init_db()

app = FastAPI(
    title="Alex — AI Technical Interview & Speaking Studio",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SessionCreate(BaseModel):
    candidate_name: str = Field(default="Candidate", min_length=1, max_length=80)
    role_title: str = Field(default="Backend / Full-Stack Engineer", max_length=100)
    track: str = Field(default="backend")
    difficulty: str = Field(default="all")
    language: str = Field(default="en")
    question_count: int = Field(default=3, ge=1, le=10)
    job_description: str = Field(default="")
    resume_text: str = Field(default="")
    proctored_mode: bool = Field(default=False)
    custom_questions: list[dict] = Field(default_factory=list)


class FollowUpSubmit(BaseModel):
    question_id: str
    follow_up_answer: str = Field(..., min_length=1)
    follow_up_score: int = Field(..., ge=0, le=100)
    follow_up_feedback: str = Field(default="")
    boosted_score: Optional[int] = Field(default=None, ge=0, le=100)
    boosted_grade: Optional[str] = Field(default=None)


class SessionComplete(BaseModel):
    proctoring_summary: dict = Field(default_factory=dict)


class AnswerSubmit(BaseModel):
    question_id: str
    answer_text: str = Field(..., min_length=1)
    code_notes: str = Field(default="")
    question_override: Optional[dict] = None


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "alex-interview-studio",
        "version": app.version,
        "tracks": list(QUESTION_BANK.keys()),
        "total_questions": len(all_questions()),
    }


@app.get("/api/questions")
def list_all_questions(track: str = "all", difficulty: str = "all"):
    return {"questions": get_questions_for_session(track, difficulty, limit=50)}


@app.post("/api/sessions", status_code=201)
def create_session(payload: SessionCreate):
    track = payload.track if (payload.track in QUESTION_BANK or payload.track == "all") else "backend"
    questions = (
        payload.custom_questions[: payload.question_count]
        if payload.custom_questions
        else get_questions_for_session(
            track,
            payload.difficulty,
            f"{payload.job_description}\n{payload.resume_text}",
            limit=payload.question_count,
        )
    )
    q_ids = [q["id"] for q in questions]

    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO interview_sessions (
                candidate_name, role_title, track, difficulty, language,
                question_count, job_description, resume_text, question_ids, questions_json, proctored_mode
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.candidate_name.strip(),
                payload.role_title.strip(),
                track,
                payload.difficulty,
                payload.language,
                len(questions),
                payload.job_description,
                payload.resume_text,
                json.dumps(q_ids),
                json.dumps(questions),
                1 if payload.proctored_mode else 0,
            ),
        )
        conn.commit()
        session_id = cur.lastrowid

    return {
        "session_id": session_id,
        "candidate_name": payload.candidate_name.strip(),
        "role_title": payload.role_title.strip(),
        "track": track,
        "difficulty": payload.difficulty,
        "language": payload.language,
        "proctored_mode": payload.proctored_mode,
        "status": "in_progress",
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
            code_notes=payload.code_notes,
            custom_api_key=x_gemini_api_key or "",
            question_override=payload.question_override,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    q_obj = payload.question_override or find_question(payload.question_id)
    q_text = q_obj["prompt"] if q_obj else payload.question_id

    with get_conn() as conn:
        # Upsert answer cleanly if user re-submits for the same question in a session
        conn.execute(
            "DELETE FROM interview_answers WHERE session_id = ? AND question_id = ?",
            (session_id, payload.question_id),
        )
        conn.execute(
            """
            INSERT INTO interview_answers (
                session_id, question_id, question_text, answer_text, code_notes,
                overall_score, grade, accuracy_score, depth_score, clarity_score,
                edge_cases_score, matched_concepts, missed_concepts, feedback, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                payload.question_id,
                q_text,
                payload.answer_text,
                payload.code_notes,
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


@app.post("/api/sessions/{session_id}/followup")
def submit_follow_up(session_id: int, payload: FollowUpSubmit):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id FROM interview_answers WHERE session_id = ? AND question_id = ?",
            (session_id, payload.question_id),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Answer not found for follow-up update")
        conn.execute(
            """
            UPDATE interview_answers
            SET follow_up_answer = ?,
                follow_up_score = ?,
                follow_up_feedback = ?,
                overall_score = COALESCE(?, overall_score),
                grade = COALESCE(?, grade)
            WHERE session_id = ? AND question_id = ?
            """,
            (
                payload.follow_up_answer,
                payload.follow_up_score,
                payload.follow_up_feedback,
                payload.boosted_score,
                payload.boosted_grade,
                session_id,
                payload.question_id,
            ),
        )
        conn.commit()
    return {"status": "saved"}


@app.post("/api/sessions/{session_id}/complete")
def complete_session(session_id: int, payload: Optional[SessionComplete] = None):
    proctoring_json = json.dumps(payload.proctoring_summary if payload else {})
    with get_conn() as conn:
        session = conn.execute(
            "SELECT * FROM interview_sessions WHERE id = ?", (session_id,)
        ).fetchone()
        if not session:
            raise HTTPException(status_code=404, detail="Interview session not found")
        conn.execute(
            "UPDATE interview_sessions SET status = 'completed', proctoring_summary = ? WHERE id = ?",
            (proctoring_json, session_id),
        )
        conn.commit()
    return get_session_report(session_id)


@app.get("/api/sessions/{session_id}")
def get_session_report(session_id: int):
    with get_conn() as conn:
        session = conn.execute(
            "SELECT * FROM interview_sessions WHERE id = ?", (session_id,)
        ).fetchone()
        if not session:
            raise HTTPException(status_code=404, detail="Interview session not found")
        answers = conn.execute(
            "SELECT * FROM interview_answers WHERE session_id = ? ORDER BY id ASC",
            (session_id,),
        ).fetchall()

    q_ids = json.loads(session["question_ids"] or "[]")
    stored_questions = json.loads(session["questions_json"] or "[]")
    questions = stored_questions if stored_questions else [q for qid in q_ids if (q := find_question(qid)) is not None]

    parsed_answers = []
    missed_freq = {}
    for row in answers:
        matched = json.loads(row["matched_concepts"] or "[]")
        missed = json.loads(row["missed_concepts"] or "[]")
        for m in missed:
            missed_freq[m] = missed_freq.get(m, 0) + 1
        parsed_answers.append({**dict(row), "matched_concepts": matched, "missed_concepts": missed})

    avg_score = round(sum(a["overall_score"] for a in parsed_answers) / len(parsed_answers), 1) if parsed_answers else 0.0
    axes = {
        "accuracy_score": round(sum(a["accuracy_score"] for a in parsed_answers) / len(parsed_answers), 1) if parsed_answers else 0,
        "depth_score": round(sum(a["depth_score"] for a in parsed_answers) / len(parsed_answers), 1) if parsed_answers else 0,
        "clarity_score": round(sum(a["clarity_score"] for a in parsed_answers) / len(parsed_answers), 1) if parsed_answers else 0,
        "edge_cases_score": round(sum(a["edge_cases_score"] for a in parsed_answers) / len(parsed_answers), 1) if parsed_answers else 0,
    }
    weak_topics = [
        {"concept": k, "mentions": v}
        for k, v in sorted(missed_freq.items(), key=lambda kv: (-kv[1], kv[0]))[:8]
    ]
    verdict = compute_verdict(avg_score, len(parsed_answers))
    proctoring_summary = json.loads(session["proctoring_summary"] or "{}")

    return {
        "session": {**dict(session), "question_ids": q_ids, "proctored_mode": bool(session["proctored_mode"])},
        "questions": questions,
        "answers": parsed_answers,
        "average_score": avg_score,
        "axes": axes,
        "weak_topics": weak_topics,
        "proctoring": proctoring_summary,
        **verdict,
    }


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
            LIMIT 30
            """
        ).fetchall()
    return [dict(r) for r in rows]


@app.delete("/api/sessions/{session_id}", status_code=204)
def delete_session(session_id: int):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM interview_sessions WHERE id = ?", (session_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Interview session not found")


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
