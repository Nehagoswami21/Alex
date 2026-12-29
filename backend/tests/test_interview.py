import os
from fastapi.testclient import TestClient


def test_interview_session_and_rubric(tmp_path, monkeypatch):
    monkeypatch.setenv("ALEX_DB_PATH", str(tmp_path / "alex_test.db"))
    from app.database import init_db
    from app.main import app

    init_db()
    client = TestClient(app)

    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    s = client.post(
        "/api/sessions",
        json={
            "candidate_name": "Neha Giri Goswami",
            "track": "backend",
            "difficulty": "all",
            "language": "en",
            "job_description": "PostgreSQL indexing, JWT RBAC, and idempotent REST APIs",
        },
    )
    assert s.status_code == 201
    session_data = s.json()
    session_id = session_data["session_id"]
    first_q = session_data["questions"][0]

    ans = client.post(
        f"/api/sessions/{session_id}/answer",
        json={
            "question_id": first_q["id"],
            "answer_text": (
                "We use an idempotency key header stored with a unique constraint inside a PostgreSQL transaction "
                "so duplicate retries return the cached response safely without creating duplicate writes. "
                "We also check HTTP 401/403 JWT bearer expiry and handle errors cleanly."
            ),
        },
    )
    assert ans.status_code == 200
    ev = ans.json()
    assert ev["overall_score"] >= 65
    assert ev["grade"] in ("S", "A", "B")
    assert len(ev["matched_concepts"]) >= 2

    sessions = client.get("/api/sessions")
    assert sessions.status_code == 200
    assert len(sessions.json()) == 1

    stats = client.get("/api/analytics")
    assert stats.status_code == 200
    assert stats.json()["answers"] == 1
