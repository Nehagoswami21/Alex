import json
import os
import re
import requests
from app.question_bank import QUESTION_BANK, all_questions


def get_questions_for_session(
    track: str,
    difficulty: str = "all",
    job_description: str = "",
    limit: int = 5,
):
    pool = list(all_questions() if track == "all" else QUESTION_BANK.get(track, QUESTION_BANK["backend"]))
    if difficulty and difficulty != "all":
        filtered = [q for q in pool if q["difficulty"] == difficulty]
        if filtered:
            pool = filtered

    jd_lower = (job_description or "").lower()
    if jd_lower:
        pool.sort(
            key=lambda q: sum(1 for c in q["concepts"] if c in jd_lower),
            reverse=True,
        )
    return pool[: max(1, min(limit, len(pool)))]


def find_question(question_id: str) -> dict | None:
    for q in all_questions():
        if q["id"] == question_id:
            return q
    return None


def compute_verdict(avg_score: float, answered_count: int) -> dict:
    if answered_count == 0:
        return {
            "verdict": "Incomplete",
            "summary": "Complete at least one prompt to generate an engineering hiring signal.",
        }
    if avg_score >= 85:
        return {
            "verdict": "Strong Hire",
            "summary": "Consistently articulates core mechanisms, trade-offs, and production safeguards.",
        }
    if avg_score >= 72:
        return {
            "verdict": "Hire",
            "summary": "Solid production-oriented reasoning across architecture and edge cases.",
        }
    if avg_score >= 58:
        return {
            "verdict": "Lean Hire",
            "summary": "Good core foundation; deepen failure-mode and scaling trade-off examples.",
        }
    return {
        "verdict": "Needs Practice",
        "summary": "Review missed concepts and practice structured STAR/architecture explanations.",
    }


CONCEPT_SYNONYMS: dict[str, tuple[str, ...]] = {
    "idempotency key": ("idempotency", "unique key", "request id", "dedupe", "deduplicate", "unique token"),
    "unique constraint": ("unique index", "primary key", "prevent duplicate", "db constraint"),
    "transaction": ("atomic", "acid", "commit", "rollback"),
    "explain analyze": ("query plan", "execution plan", "explain plan", "slow query"),
    "composite index": ("multi-column index", "compound index", "covering index"),
    "pagination": ("cursor", "keyset", "offset limit", "page size"),
    "exponential backoff": ("backoff", "double the delay", "increasing delay", "wait longer"),
    "dead-letter": ("dlq", "dead letter", "failed queue", "poison queue"),
    "token bucket": ("rate limit", "leaky bucket", "refill rate"),
    "sliding window": ("rolling window", "moving window", "time window"),
    "chunking": ("split text", "chunks", "split document", "segment"),
    "grounding": ("hallucinat", "evidence", "source context", "abstain"),
    "doubly linked list": ("linked list", "prev and next", "prev pointer", "next pointer"),
    "hash map": ("dictionary", "dict", "hashmap", "hash table"),
    "hmac": ("shared secret", "webhook secret", "verify signature", "sha256"),
    "rbac": ("role", "admin role", "permission", "access control", "authorization"),
    "401": ("unauthorized", "unauthenticated", "missing token", "invalid token"),
    "403": ("forbidden", "access denied", "permission denied"),
    "429": ("too many requests", "rate limited", "throttled"),
    "event loop": ("single thread", "main thread", "non-blocking", "async loop"),
    "blocking": ("synchronous", "stalls", "freezes", "blocks thread"),
    "expand and contract": ("dual write", "backward compatible", "two step migration"),
    "abortcontroller": ("cancel request", "abort fetch", "stale request"),
    "httponly": ("http only", "not readable by js", "xss safe"),
}


def _concept_matched(concept: str, lower_text: str) -> bool:
    candidates = (concept, *CONCEPT_SYNONYMS.get(concept.lower(), ()))
    return any(
        re.search(rf"(?<![a-z0-9]){re.escape(term)}(?![a-z0-9])", lower_text)
        for term in candidates
    )


def _evaluate_deterministic(question: dict, answer_text: str, code_notes: str = "") -> dict:
    combined = f"{answer_text or ''}\n{code_notes or ''}".strip()
    lower = combined.lower()
    concepts = question.get("concepts", [])

    matched = [c for c in concepts if _concept_matched(c, lower)]
    missed = [c for c in concepts if c not in matched]

    word_count = len(re.findall(r"\b\w+\b", combined))
    coverage = (len(matched) / len(concepts)) if concepts else 0.5
    is_brief = word_count < 12

    accuracy_score = min(100, max(15, int(round((15 if is_brief else 24) + coverage * 76))))
    has_tradeoffs = any(
        kw in lower for kw in ("latency", "tradeoff", "trade-off", "scale", "because", "compare", "ms", "fail", "retry", "o(n)", "o(1)")
    )
    depth_score = min(
        100,
        max(18, int(round((18 if is_brief else 28) + min(word_count, 90) * 0.55 + (15 if has_tradeoffs else 0)))),
    )
    sentence_count = len([s for s in re.split(r"[.!?]+", answer_text or "") if s.strip()])
    clarity_score = min(
        100,
        max(22, int(round((24 if is_brief else 36) + min(sentence_count, 5) * 10 + (10 if word_count >= 25 else 0)))),
    )
    edge_hit = any(
        kw in lower for kw in ("error", "timeout", "fallback", "401", "403", "429", "concurrent", "duplicate", "edge", "security", "crash")
    )
    edge_cases_score = min(100, max(15, int(round((18 if is_brief else 30) + coverage * 44 + (26 if edge_hit else 0)))))

    overall = int(round(
        accuracy_score * 0.4 + depth_score * 0.25 + clarity_score * 0.15 + edge_cases_score * 0.2
    ))
    grade = "S" if overall >= 90 else "A" if overall >= 80 else "B" if overall >= 65 else "C"

    missed_str = ", ".join(missed[:3]) or "edge cases and failure modes"
    if overall >= 82:
        feedback = "Thank you—well structured and thorough across core mechanisms, trade-offs, and production safeguards."
    elif overall >= 60:
        feedback = f"Thank you for your response. You have a sound foundation; candidly, stronger depth on {missed_str} is needed for a strong-hire bar."
    else:
        feedback = f"Thank you for answering. Honestly, this response is too brief for an engineering screen and omits key concepts such as {missed_str}."

    return {
        "overall_score": overall,
        "grade": grade,
        "accuracy_score": accuracy_score,
        "depth_score": depth_score,
        "clarity_score": clarity_score,
        "edge_cases_score": edge_cases_score,
        "matched_concepts": matched,
        "missed_concepts": missed[:5],
        "feedback": feedback,
        "sample_answer": question.get("sample_answer", ""),
        "follow_up": question.get("follow_up", ""),
        "source": "Alex Local Rubric Engine (Free Mode)",
    }


def evaluate_answer(
    question_id: str,
    answer_text: str,
    code_notes: str = "",
    custom_api_key: str = "",
    question_override: dict | None = None,
) -> dict:
    question = question_override or find_question(question_id)
    if not question:
        raise ValueError("Unknown question_id")

    api_key = (custom_api_key or os.getenv("GEMINI_API_KEY") or "").strip()
    if api_key and not api_key.startswith("your_"):
        prompt = (
            "Evaluate this technical interview answer strictly and return ONLY valid JSON with keys: "
            "overall_score (0-100), accuracy_score (0-100), depth_score (0-100), clarity_score (0-100), "
            "edge_cases_score (0-100), feedback (2 sentences), follow_up (1 question).\n\n"
            f"Question: {question['prompt']}\nCandidate Answer: {answer_text}\nCode/Design Notes: {code_notes}"
        )
        resp = requests.post(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
            headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
            },
            timeout=20,
        )
        if resp.status_code in (401, 403):
            raise RuntimeError(f"Invalid or unauthorized Gemini API key (HTTP {resp.status_code}).")
        if resp.status_code == 429:
            raise RuntimeError("Gemini API rate limit exceeded (HTTP 429).")
        if resp.status_code == 200:
            raw = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw)
            det = _evaluate_deterministic(question, answer_text, code_notes)
            overall = int(parsed.get("overall_score", det["overall_score"]))
            grade = "S" if overall >= 90 else "A" if overall >= 80 else "B" if overall >= 65 else "C"
            return {
                **det,
                "overall_score": overall,
                "grade": grade,
                "accuracy_score": int(parsed.get("accuracy_score", det["accuracy_score"])),
                "depth_score": int(parsed.get("depth_score", det["depth_score"])),
                "clarity_score": int(parsed.get("clarity_score", det["clarity_score"])),
                "edge_cases_score": int(parsed.get("edge_cases_score", det["edge_cases_score"])),
                "feedback": parsed.get("feedback", det["feedback"]),
                "follow_up": parsed.get("follow_up", det["follow_up"]),
                "source": "Gemini 2.5 Flash Rubric",
            }

    return _evaluate_deterministic(question, answer_text, code_notes)
