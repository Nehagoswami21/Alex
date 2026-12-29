import os
import sqlite3
from contextlib import contextmanager

DEFAULT_DB = os.path.join(os.path.dirname(os.path.dirname(__file__)), "alex_studio.db")


def get_db_path() -> str:
    return os.getenv("ALEX_DB_PATH", DEFAULT_DB)


def init_db() -> None:
    db_path = get_db_path()
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    with sqlite3.connect(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS interview_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                candidate_name TEXT NOT NULL,
                role_title TEXT DEFAULT 'Software Engineer',
                track TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                language TEXT DEFAULT 'en',
                question_count INTEGER DEFAULT 3,
                job_description TEXT DEFAULT '',
                resume_text TEXT DEFAULT '',
                question_ids TEXT DEFAULT '[]',
                questions_json TEXT DEFAULT '[]',
                proctored_mode INTEGER DEFAULT 0,
                proctoring_summary TEXT DEFAULT '{}',
                status TEXT DEFAULT 'in_progress',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        cols = {row[1] for row in conn.execute("PRAGMA table_info(interview_sessions)").fetchall()}
        if "proctored_mode" not in cols:
            conn.execute("ALTER TABLE interview_sessions ADD COLUMN proctored_mode INTEGER DEFAULT 0")
        if "proctoring_summary" not in cols:
            conn.execute("ALTER TABLE interview_sessions ADD COLUMN proctoring_summary TEXT DEFAULT '{}'")
        if "questions_json" not in cols:
            conn.execute("ALTER TABLE interview_sessions ADD COLUMN questions_json TEXT DEFAULT '[]'")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS interview_answers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                question_id TEXT NOT NULL,
                question_text TEXT NOT NULL,
                answer_text TEXT NOT NULL,
                code_notes TEXT DEFAULT '',
                overall_score INTEGER NOT NULL,
                grade TEXT NOT NULL,
                accuracy_score INTEGER NOT NULL,
                depth_score INTEGER NOT NULL,
                clarity_score INTEGER NOT NULL,
                edge_cases_score INTEGER NOT NULL,
                matched_concepts TEXT NOT NULL,
                missed_concepts TEXT NOT NULL,
                feedback TEXT NOT NULL,
                source TEXT NOT NULL,
                follow_up_answer TEXT DEFAULT '',
                follow_up_score INTEGER DEFAULT 0,
                follow_up_feedback TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (session_id) REFERENCES interview_sessions (id) ON DELETE CASCADE
            )
            """
        )
        ans_cols = {row[1] for row in conn.execute("PRAGMA table_info(interview_answers)").fetchall()}
        if "follow_up_answer" not in ans_cols:
            conn.execute("ALTER TABLE interview_answers ADD COLUMN follow_up_answer TEXT DEFAULT ''")
        if "follow_up_score" not in ans_cols:
            conn.execute("ALTER TABLE interview_answers ADD COLUMN follow_up_score INTEGER DEFAULT 0")
        if "follow_up_feedback" not in ans_cols:
            conn.execute("ALTER TABLE interview_answers ADD COLUMN follow_up_feedback TEXT DEFAULT ''")
        conn.commit()


@contextmanager
def get_conn():
    conn = sqlite3.connect(get_db_path())
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
    finally:
        conn.close()
