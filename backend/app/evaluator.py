import json
import os
import re
import requests

QUESTION_BANK = {
    "backend": [
        {
            "id": "be-1",
            "difficulty": "entry",
            "prompt": "How do you design idempotent REST endpoints and prevent duplicate writes under network retries?",
            "prompt_ja": "ネットワーク再試行時に重複書き込みを防ぐための冪等なREST API設計について説明してください。",
            "concepts": ["idempotency key", "unique constraint", "http", "put", "post", "transaction", "retry", "status code"],
            "sample_answer": "Require an Idempotency-Key header stored with a unique DB constraint alongside the request hash inside a database transaction. Replayed retries return the original stored response instead of creating duplicate records, while PUT/DELETE remain naturally idempotent.",
            "follow_up": "Where would you expire old idempotency keys and how would you handle concurrent requests with the same key?",
        },
        {
            "id": "be-2",
            "difficulty": "mid",
            "prompt": "Explain how JWT authentication with Role-Based Access Control (RBAC) works in FastAPI, and how you handle token expiry or revocation.",
            "prompt_ja": "FastAPIにおけるJWT認証とロールベースアクセス制御（RBAC）、およびトークンの失効処理について説明してください。",
            "concepts": ["jwt", "bearer", "signature", "expiration", "refresh token", "rbac", "dependency", "403", "401"],
            "sample_answer": "Issue short-lived signed JWT access tokens containing user ID, role, and exp claim. Validate tokens in FastAPI Depends() dependencies, return 401 on invalid/expired tokens and 403 on insufficient role permissions, and pair with rotating refresh tokens or a Redis revocation denylist.",
            "follow_up": "Why shouldn't sensitive PII be placed inside a JWT payload even when signed?",
        },
        {
            "id": "be-3",
            "difficulty": "senior",
            "prompt": "A PostgreSQL query backing your core API degraded from 12ms to 1.8s in production. Walk through your debugging and indexing strategy.",
            "prompt_ja": "本番環境のPostgreSQLクエリが12msから1.8秒へ悪化した場合の調査手順とインデックス戦略を説明してください。",
            "concepts": ["explain analyze", "index", "seq scan", "n+1", "connection pool", "composite index", "pagination", "cache"],
            "sample_answer": "Run EXPLAIN (ANALYZE, BUFFERS) to inspect sequential scans vs index scans, check N+1 ORM queries, verify selectivity for composite B-Tree indexes matching WHERE/ORDER BY order, switch offset pagination to keyset pagination, and verify connection pool saturation.",
            "follow_up": "When can adding an extra index hurt write throughput?",
        },
    ],
    "fullstack": [
        {
            "id": "fs-1",
            "difficulty": "entry",
            "prompt": "How do you diagnose and resolve CORS failures between a Vercel React frontend and a FastAPI backend?",
            "prompt_ja": "VercelのReactフロントエンドとFastAPIバックエンド間のCORSエラーをどのように調査・解決しますか？",
            "concepts": ["cors", "preflight", "options", "access-control-allow-origin", "credentials", "middleware", "wildcard"],
            "sample_answer": "Inspect preflight OPTIONS responses and headers in DevTools. Configure FastAPI CORSMiddleware with explicit allowed origins (avoiding '*' when allow_credentials=True) and ensure global exception handlers also attach CORS headers so 500 errors aren't masked as CORS blocks.",
            "follow_up": "Why do unhandled 500 responses sometimes show up as CORS errors in Chrome?",
        },
        {
            "id": "fs-2",
            "difficulty": "mid",
            "prompt": "Compare WebSockets vs Server-Sent Events (SSE) for real-time AI token streaming and live notifications.",
            "prompt_ja": "AIトークンストリーミングやライブ通知におけるWebSocketとServer-Sent Events (SSE) の違いを説明してください。",
            "concepts": ["sse", "websocket", "unidirectional", "bidirectional", "http", "reconnect", "streaming"],
            "sample_answer": "SSE runs over standard HTTP with automatic browser reconnection and lower proxy friction, ideal for unidirectional server-to-client LLM token streams. WebSockets open a full-duplex TCP connection needed when clients also push high-frequency real-time events.",
            "follow_up": "How do you authenticate an EventSource/SSE request cleanly?",
        },
    ],
    "system_design": [
        {
            "id": "sd-1",
            "difficulty": "mid",
            "prompt": "Design a reliable webhook delivery system with retries, exponential backoff, and a dead-letter queue.",
            "prompt_ja": "指数バックオフによる再試行とデッドレターキューを備えた高信頼なWebhook配信システムを設計してください。",
            "concepts": ["queue", "retry", "exponential backoff", "jitter", "dead-letter", "hmac", "signature", "timeout", "idempotent"],
            "sample_answer": "Enqueue events atomically, dispatch via async workers with strict HTTP timeouts, sign payloads with HMAC-SHA256 headers, retry transient 5xx/timeouts using exponential backoff + jitter, and route exhausted deliveries to a dead-letter queue with manual replay.",
            "follow_up": "Why is random jitter critical during exponential backoff?",
        },
        {
            "id": "sd-2",
            "difficulty": "senior",
            "prompt": "Design a rate-limited multi-tenant AI API gateway that prevents noisy neighbors without adding heavy latency.",
            "prompt_ja": "低遅延を維持しつつマルチテナントの過剰利用を防ぐAPIレート制限ゲートウェイを設計してください。",
            "concepts": ["token bucket", "sliding window", "redis", "atomic", "lua", "429", "retry-after", "quota"],
            "sample_answer": "Implement a Token Bucket or Sliding Window Counter in Redis using atomic Lua scripts keyed by tenant/IP, return HTTP 429 with Retry-After headers when exhausted, enforce per-tier token budgets, and fail-open/degrade gracefully if cache is briefly unreachable.",
            "follow_up": "Compare Fixed Window vs Sliding Window counters under burst traffic at minute boundaries.",
        },
    ],
    "ai_ml": [
        {
            "id": "ai-1",
            "difficulty": "entry",
            "prompt": "How do you structure a Retrieval-Augmented Generation (RAG) pipeline and evaluate whether hallucinations are dropping?",
            "prompt_ja": "RAGパイプラインの設計方法と、ハルシネーション低減の評価手法について説明してください。",
            "concepts": ["chunking", "embedding", "vector", "retrieval", "top-k", "grounding", "citation", "evaluation", "overlap"],
            "sample_answer": "Split documents with semantic overlap, embed and index chunks with metadata filters, retrieve top-k (optionally rerank), instruct the LLM to cite retrieved context and abstain when evidence is absent, and measure faithfulness + context recall against a golden eval set.",
            "follow_up": "What happens if chunk size is too small vs too large?",
        },
        {
            "id": "ai-2",
            "difficulty": "mid",
            "prompt": "How do you enforce reliable JSON outputs and zero-crash fallbacks when integrating external LLM APIs in production?",
            "prompt_ja": "本番環境で外部LLM APIを統合する際、安定したJSON出力とフォールバック処理をどう実装しますか？",
            "concepts": ["schema", "pydantic", "response_mime_type", "timeout", "fallback", "429", "validation", "deterministic"],
            "sample_answer": "Pass structured response_mime_type constraints, strip markdown fences defensively, validate against Pydantic schemas, enforce strict timeouts, pass keys in headers (not query URLs), and surface explicit errors or deterministic local rule fallbacks on 429/timeout.",
            "follow_up": "Why should API keys be passed in headers like x-goog-api-key rather than URL query parameters?",
        },
    ],
}


def get_questions_for_session(track: str, difficulty: str = "all", job_description: str = ""):
    pool = list(QUESTION_BANK.get(track, QUESTION_BANK["backend"]))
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
    return pool


def _find_question(question_id: str) -> dict | None:
    for items in QUESTION_BANK.values():
        for q in items:
            if q["id"] == question_id:
                return q
    return None


def _evaluate_deterministic(question: dict, answer_text: str) -> dict:
    text = (answer_text or "").strip()
    lower = text.lower()
    concepts = question.get("concepts", [])

    matched = [
        c for c in concepts
        if re.search(rf"(?<![a-z0-9]){re.escape(c)}(?![a-z0-9])", lower)
    ]
    missed = [c for c in concepts if c not in matched]

    word_count = len(re.findall(r"\b\w+\b", text))
    coverage = (len(matched) / len(concepts)) if concepts else 0.5

    accuracy_score = min(100, max(20, int(round(25 + coverage * 75))))
    has_metrics_or_tradeoffs = any(
        kw in lower for kw in ("latency", "tradeoff", "trade-off", "scale", "because", "compare", "ms", "fail", "retry")
    )
    depth_score = min(100, max(25, int(round(30 + min(word_count, 90) * 0.55 + (15 if has_metrics_or_tradeoffs else 0)))))
    sentence_count = len([s for s in re.split(r"[.!?]+", text) if s.strip()])
    clarity_score = min(100, max(30, int(round(40 + min(sentence_count, 5) * 10 + (10 if word_count >= 25 else 0)))))
    edge_hit = any(
        kw in lower for kw in ("error", "timeout", "fallback", "401", "403", "429", "concurrent", "duplicate", "edge", "security")
    )
    edge_cases_score = min(100, max(20, int(round(35 + coverage * 40 + (25 if edge_hit else 0)))))

    overall = int(round(
        accuracy_score * 0.4 + depth_score * 0.25 + clarity_score * 0.15 + edge_cases_score * 0.2
    ))
    grade = "S" if overall >= 90 else "A" if overall >= 80 else "B" if overall >= 65 else "C"

    if overall >= 80:
        feedback = "Strong technical response covering core mechanisms, trade-offs, and production safeguards."
    elif overall >= 60:
        feedback = f"Solid foundation. To reach senior-level depth, explicitly discuss {', '.join(missed[:3]) or 'edge cases and failure modes'}."
    else:
        feedback = f"Brief answer—expand with concrete architecture details and mention {', '.join(missed[:4]) or 'core implementation concepts'}."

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


def evaluate_answer(question_id: str, answer_text: str, custom_api_key: str = "") -> dict:
    question = _find_question(question_id)
    if not question:
        raise ValueError("Unknown question_id")

    api_key = (custom_api_key or os.getenv("GEMINI_API_KEY") or "").strip()
    if api_key and not api_key.startswith("your_"):
        try:
            prompt = (
                "Evaluate this technical interview answer strictly and return ONLY valid JSON with keys: "
                "overall_score (0-100), accuracy_score (0-100), depth_score (0-100), clarity_score (0-100), "
                "edge_cases_score (0-100), feedback (2 sentences), follow_up (1 question).\n\n"
                f"Question: {question['prompt']}\nCandidate Answer: {answer_text}"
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
            if resp.status_code == 200:
                raw = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(raw)
                det = _evaluate_deterministic(question, answer_text)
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
        except Exception:
            pass

    return _evaluate_deterministic(question, answer_text)
