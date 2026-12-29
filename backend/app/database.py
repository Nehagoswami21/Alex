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
                track TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                language TEXT DEFAULT 'en',
                job_description TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS interview_answers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                question_id TEXT NOT NULL,
                question_text TEXT NOT NULL,
                answer_text TEXT NOT NULL,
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
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (session_id) REFERENCES interview_sessions (id)
            )
            """
        )
        conn.commit()


@contextmanager
def get_conn():
    conn = sqlite3.connect(get_db_path())
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()
