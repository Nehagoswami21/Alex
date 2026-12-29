from fastapi.testclient import TestClient


def test_end_to_end_interview_lifecycle(tmp_path, monkeypatch):
    monkeypatch.setenv("ALEX_DB_PATH", str(tmp_path / "alex_e2e.db"))
    from app.database import init_db
    from app.main import app

    init_db()
    client = TestClient(app)

    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["total_questions"] >= 15

    q_list = client.get("/api/questions?track=dsa_coding")
    assert q_list.status_code == 200
    assert len(q_list.json()["questions"]) >= 3

    s = client.post(
        "/api/sessions",
        json={
            "candidate_name": "Neha Giri Goswami",
            "role_title": "Backend SDE",
            "track": "backend",
            "difficulty": "all",
            "question_count": 3,
            "job_description": "PostgreSQL indexing and idempotent REST APIs",
            "proctored_mode": True,
        },
    )
    assert s.status_code == 201
    session_data = s.json()
    session_id = session_data["session_id"]
    assert session_data["proctored_mode"] is True
    assert len(session_data["questions"]) == 3

    ans = client.post(
        f"/api/sessions/{session_id}/answer",
        json={
            "question_id": "be-1",
            "answer_text": (
                "We require an Idempotency-Key HTTP header stored with a unique constraint inside a PostgreSQL transaction "
                "so network retries return the stored status code safely without duplicate POST/PUT writes. "
                "We handle concurrent retries cleanly."
            ),
            "code_notes": "CREATE UNIQUE INDEX idx_idem ON idempotency_keys(key);",
        },
    )
    assert ans.status_code == 200
    ev = ans.json()
    assert ev["overall_score"] >= 65
    assert ev["grade"] in ("S", "A", "B")

    fu = client.post(
        f"/api/sessions/{session_id}/followup",
        json={
            "question_id": "be-1",
            "follow_up_answer": "Expire keys after 24h TTL with a Redis lock.",
            "follow_up_score": 90,
            "follow_up_feedback": "Clear follow-up defense.",
            "boosted_score": min(100, ev["overall_score"] + 4),
            "boosted_grade": "A",
        },
    )
    assert fu.status_code == 200

    completed = client.post(
        f"/api/sessions/{session_id}/complete",
        json={
            "proctoring_summary": {
                "camera_enabled": True,
                "posture_score": 88,
                "framing_score": 84,
                "lighting_score": 82,
                "focus_score": 96,
                "tab_switches": 0,
            }
        },
    )
    assert completed.status_code == 200
    report = completed.json()
    assert report["session"]["status"] == "completed"
    assert report["proctoring"]["posture_score"] == 88
    assert report["verdict"] in ("Strong Hire", "Hire", "Lean Hire", "Needs Practice")
    assert len(report["answers"]) == 1

    stats = client.get("/api/analytics")
    assert stats.status_code == 200
    assert stats.json()["answers"] == 1

    deleted = client.delete(f"/api/sessions/{session_id}")
    assert deleted.status_code == 204
