export const TRACKS = [
  {
    id: 'all',
    label: 'Full-Stack Loop (All Tracks)',
    short: 'Full Loop',
    description: 'Cross-domain technical loop spanning Backend, Systems, Full-Stack, AI & DSA',
  },
  {
    id: 'backend',
    label: 'Backend (Python / FastAPI)',
    short: 'Backend',
    description: 'REST idempotency, JWT RBAC, PostgreSQL tuning, async tasks & ACID writes',
  },
  {
    id: 'fullstack',
    label: 'Full-Stack (React / APIs)',
    short: 'Full-Stack',
    description: 'CORS & cookies, SSE vs WebSockets, state sync, optimistic UI',
  },
  {
    id: 'system_design',
    label: 'System Design & Scale',
    short: 'Sys Design',
    description: 'Webhook DLQs, HMAC signing, Redis rate limiters & multi-region scale',
  },
  {
    id: 'ai_ml',
    label: 'AI / ML & RAG',
    short: 'AI / ML',
    description: 'RAG faithfulness, structured JSON outputs, safety & cost optimization',
  },
  {
    id: 'dsa_coding',
    label: 'DSA & Live Coding',
    short: 'DSA / Code',
    description: 'LRU Cache O(1), sliding window limits, concurrency & algorithmic complexity',
  },
];

export const DEMO_PROFILE = {
  candidate_name: 'Neha Giri Goswami',
  role_title: 'Backend & AI Software Engineer',
  track: 'backend',
  difficulty: 'all',
  question_count: 5,
  timer_minutes: 15,
  job_description:
    'Seeking a Software Engineer experienced with Python/FastAPI, PostgreSQL indexing, JWT RBAC authentication, resilient async retries/webhooks, React frontends, and production Gemini/RAG integration.',
  resume_text:
    'Ex-AI Engineer Intern @ Infosys Springboard. Built CogniSuite (FastAPI + React + Gemini), Customer Support Portal (JWT RBAC + PostgreSQL), and Task Queue & Webhook Engine. 700+ coding problems solved.',
};

export const QUESTION_BANK = {
  backend: [
    {
      id: 'be-1',
      track: 'backend',
      difficulty: 'entry',
      prompt: 'How do you design idempotent REST endpoints and prevent duplicate writes under network retries?',
      prompt_ja: 'ネットワーク再試行時に重複書き込みを防ぐための冪等なREST API設計について説明してください。',
      hint: 'Think about client-generated Idempotency-Key headers, DB unique constraints, request payload hashing, and atomic transactions.',
      code_snippet: `POST /api/v1/payments
Headers:
  Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d
Body:
  { "order_id": "ord_402", "amount_cents": 4900 }`,
      concepts: ['idempotency key', 'unique constraint', 'http', 'put', 'post', 'transaction', 'retry', 'status code'],
      sample_answer:
        'Require an Idempotency-Key header stored with a unique DB constraint alongside a SHA-256 request hash inside an atomic database transaction. Replayed retries return the original stored response instead of creating duplicate rows, while mismatched payloads with the same key return 422/409.',
      follow_up: 'Where would you expire old idempotency keys and how would you handle two concurrent in-flight requests with the same key?',
    },
    {
      id: 'be-2',
      track: 'backend',
      difficulty: 'mid',
      prompt: 'Explain how JWT authentication with Role-Based Access Control (RBAC) works in FastAPI, and how you handle token expiry or revocation.',
      prompt_ja: 'FastAPIにおけるJWT認証とロールベースアクセス制御（RBAC）、およびトークンの失効処理について説明してください。',
      hint: 'Cover signature verification, 401 vs 403 semantics, FastAPI Depends(), short TTL access tokens, and refresh rotation or denylist.',
      code_snippet: `@router.delete("/api/admin/users/{user_id}")
async def delete_user(
    user_id: int,
    current_user: User = Depends(require_role("admin")),
):
    ...`,
      concepts: ['jwt', 'bearer', 'signature', 'expiration', 'refresh token', 'rbac', 'dependency', '403', '401'],
      sample_answer:
        'Issue short-lived signed JWT access tokens containing sub, role, and exp claims. Validate signatures and claims inside FastAPI Depends() dependencies, returning 401 for missing/expired tokens and 403 for insufficient role permissions, paired with HttpOnly rotating refresh tokens or a Redis jti revocation list.',
      follow_up: 'Why should sensitive PII never be placed inside a JWT payload even when signed with HS256/RS256?',
    },
    {
      id: 'be-3',
      track: 'backend',
      difficulty: 'senior',
      prompt: 'A PostgreSQL query backing your core API degraded from 12ms to 1.8s in production. Walk through your debugging and indexing strategy.',
      prompt_ja: '本番環境のPostgreSQLクエリが12msから1.8秒へ悪化した場合の調査手順とインデックス戦略を説明してください。',
      hint: 'Start with EXPLAIN (ANALYZE, BUFFERS), inspect Seq Scan vs Index Scan, N+1 loops, composite column order, and keyset pagination.',
      code_snippet: `SELECT id, status, created_at
FROM tickets
WHERE tenant_id = 42 AND status = 'open'
ORDER BY created_at DESC
LIMIT 20 OFFSET 50000;`,
      concepts: ['explain analyze', 'index', 'seq scan', 'n+1', 'connection pool', 'composite index', 'pagination', 'cache'],
      sample_answer:
        'Run EXPLAIN (ANALYZE, BUFFERS) to spot sequential scans, high buffer reads, or bad row estimates. Eliminate N+1 ORM queries via eager loading, create a composite B-Tree index matching equality-then-sort order (tenant_id, status, created_at DESC), replace deep OFFSET with keyset cursor pagination, and check connection pool saturation.',
      follow_up: 'When can adding an extra B-Tree index measurably degrade write throughput and vacuum performance?',
    },
    {
      id: 'be-4',
      track: 'backend',
      difficulty: 'mid',
      prompt: 'Compare FastAPI async def routes vs synchronous def routes when calling blocking database or HTTP libraries.',
      prompt_ja: 'FastAPIでブロッキングDBやHTTPライブラリを扱う際のasync defと通常のdefルートの挙動の違いを説明してください。',
      hint: 'Explain the single-threaded asyncio event loop vs AnyIO threadpool workers, and why sync blocking I/O inside async def stalls all requests.',
      code_snippet: `@app.get("/report")
async def build_report():
    data = requests.get("https://slow.internal/api").json()  # BUG!
    return data`,
      concepts: ['event loop', 'threadpool', 'asyncio', 'blocking', 'httpx', 'concurrency', 'async', 'await'],
      sample_answer:
        'Async def routes run directly on the Uvicorn asyncio event loop; calling blocking code like requests.get() or psycopg2 inside async def freezes the entire loop for concurrent users. Standard def routes are automatically offloaded by FastAPI to an AnyIO worker threadpool, while async def routes should use true async drivers like httpx.AsyncClient or asyncpg.',
      follow_up: 'How would you size the threadpool or worker count for CPU-bound vs I/O-bound workloads?',
    },
    {
      id: 'be-5',
      track: 'backend',
      difficulty: 'senior',
      prompt: 'How do you handle database migrations safely with zero downtime when renaming or dropping a production column?',
      prompt_ja: '本番データベースのカラム名変更や削除を無停止（ゼロダウンタイム）で行うマイグレーション戦略を説明してください。',
      hint: 'Think Expand-and-Contract (parallel write, backfill, dual-read, switch reads, drop old column in a later deploy).',
      code_snippet: `-- Naive migration causes 500s during rolling deploy:
ALTER TABLE users RENAME COLUMN full_name TO display_name;`,
      concepts: ['expand and contract', 'backward compatible', 'backfill', 'rolling deploy', 'lock', 'alembic', 'migration', 'zero downtime'],
      sample_answer:
        'Use the Expand-and-Contract pattern across multiple deploys: first add the new nullable column without dropping the old one, deploy app code that dual-writes both columns, backfill historical rows in batches to avoid table locks, switch reads to the new column, and only drop the legacy column after old containers finish draining.',
      follow_up: 'Why does adding a NOT NULL column with a volatile default or full table lock cause outages in older PostgreSQL versions?',
    },
  ],
  fullstack: [
    {
      id: 'fs-1',
      track: 'fullstack',
      difficulty: 'entry',
      prompt: 'How do you diagnose and resolve CORS failures between a Vercel React frontend and a FastAPI backend?',
      prompt_ja: 'VercelのReactフロントエンドとFastAPIバックエンド間のCORSエラーをどのように調査・解決しますか？',
      hint: 'Mention preflight OPTIONS requests, Access-Control-Allow-Origin, credentials restriction, and unhandled 500 middleware order.',
      code_snippet: `app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,  # Invalid browser combination!
)`,
      concepts: ['cors', 'preflight', 'options', 'access-control-allow-origin', 'credentials', 'middleware', 'wildcard'],
      sample_answer:
        'Inspect the OPTIONS preflight request and response headers in DevTools Network tab. Configure FastAPI CORSMiddleware with explicit allowed origins (browsers reject "*" when allow_credentials=True) and attach CORS headers inside global exception handlers so unhandled 500 errors are not masked by the browser as CORS blocks.',
      follow_up: 'Why do unhandled 500 responses sometimes appear in Chrome Console as CORS policy errors?',
    },
    {
      id: 'fs-2',
      track: 'fullstack',
      difficulty: 'mid',
      prompt: 'Compare WebSockets vs Server-Sent Events (SSE) for real-time AI token streaming and live notifications.',
      prompt_ja: 'AIトークンストリーミングやライブ通知におけるWebSocketとServer-Sent Events (SSE) の違いを説明してください。',
      hint: 'Compare directionality, HTTP/2 multiplexing, automatic reconnect, firewall/proxy friendliness, and auth headers.',
      code_snippet: `// Client-side EventSource vs fetch ReadableStream:
const source = new EventSource('/api/chat/stream');
source.onmessage = (event) => appendToken(event.data);`,
      concepts: ['sse', 'websocket', 'unidirectional', 'bidirectional', 'http', 'reconnect', 'streaming'],
      sample_answer:
        'SSE streams UTF-8 events over standard HTTP with automatic browser reconnection and Last-Event-ID recovery, making it ideal for unidirectional LLM token streaming. WebSockets establish a persistent full-duplex connection better suited for bidirectional collaborative editing or low-latency chat/gaming.',
      follow_up: 'Notice EventSource cannot set custom Authorization headers natively—how do you authenticate SSE streams cleanly?',
    },
    {
      id: 'fs-3',
      track: 'fullstack',
      difficulty: 'mid',
      prompt: 'How do you prevent race conditions and stale UI states during rapid typing in a React search or filter interface?',
      prompt_ja: 'Reactの検索・フィルタUIで素早い入力時に競合状態（レースコンディション）や古い状態の表示をどう防ぎますか？',
      hint: 'Cover debouncing, AbortController cancellation in useEffect cleanup, and stale-closure guards or React Query.',
      code_snippet: `useEffect(() => {
  const controller = new AbortController();
  fetch(\`/api/search?q=\${query}\`, { signal: controller.signal })
    .then(r => r.json()).then(setResults);
  return () => controller.abort();
}, [query]);`,
      concepts: ['abortcontroller', 'debounce', 'race condition', 'cleanup', 'stale', 'useeffect', 'cache', 'optimistic'],
      sample_answer:
        'Debounce user keystrokes before firing network calls, cancel superseded in-flight requests using AbortController inside useEffect cleanup, and guard state updates with a request-sequence check or TanStack Query so an older slow response never overwrites newer search results.',
      follow_up: 'How does optimistic UI rollback work if a mutation fails after updating local state?',
    },
    {
      id: 'fs-4',
      track: 'fullstack',
      difficulty: 'senior',
      prompt: 'Compare storing JWTs in localStorage vs HttpOnly SameSite cookies for a React + FastAPI production app.',
      prompt_ja: 'React + FastAPIの本番アプリにおいて、JWTをlocalStorageに保存する場合とHttpOnly Cookieに保存する場合のセキュリティ比較を行ってください。',
      hint: 'Contrast XSS exposure vs CSRF defense (SameSite=Lax/Strict + double-submit CSRF token) and proxy architecture.',
      code_snippet: `Set-Cookie: access_token=eyJ...; HttpOnly; Secure; SameSite=Lax; Path=/`,
      concepts: ['xss', 'csrf', 'httponly', 'samesite', 'localstorage', 'cookie', 'secure', 'origin'],
      sample_answer:
        'Tokens in localStorage can be exfiltrated by any third-party script or XSS vulnerability. Storing session/refresh tokens in HttpOnly, Secure, SameSite cookies blocks JavaScript read access and mitigates XSS token theft, while CSRF is prevented using SameSite=Lax/Strict, strict CORS origins, and CSRF tokens for state-changing requests.',
      follow_up: 'If you must use cross-domain cookies between Vercel and Render, what SameSite and domain constraints apply?',
    },
  ],
  system_design: [
    {
      id: 'sd-1',
      track: 'system_design',
      difficulty: 'mid',
      prompt: 'Design a reliable webhook delivery system with retries, exponential backoff, and a dead-letter queue.',
      prompt_ja: '指数バックオフによる再試行とデッドレターキューを備えた高信頼なWebhook配信システムを設計してください。',
      hint: 'Include outbox pattern, async queue workers, bounded HTTP timeouts, HMAC-SHA256 signatures, backoff + jitter, and DLQ replay.',
      code_snippet: `X-Webhook-Signature: t=1735450000,v1=hmac_sha256(secret, timestamp + "." + raw_body)`,
      concepts: ['queue', 'retry', 'exponential backoff', 'jitter', 'dead-letter', 'hmac', 'signature', 'timeout', 'idempotent'],
      sample_answer:
        'Write domain events and outbox jobs atomically, dispatch via async worker pools with strict connect/read timeouts, sign bodies with HMAC-SHA256 + timestamp to prevent replay attacks, retry 5xx/timeouts with exponential backoff + random jitter, and move exhausted jobs to a Dead-Letter Queue with manual/bulk replay.',
      follow_up: 'Why is random jitter critical when thousands of webhook deliveries fail against a temporarily overloaded partner?',
    },
    {
      id: 'sd-2',
      track: 'system_design',
      difficulty: 'senior',
      prompt: 'Design a rate-limited multi-tenant AI API gateway that prevents noisy neighbors without adding heavy latency.',
      prompt_ja: '低遅延を維持しつつマルチテナントの過剰利用を防ぐAPIレート制限ゲートウェイを設計してください。',
      hint: 'Discuss Token Bucket / Sliding Window in Redis via atomic Lua scripts, HTTP 429 + Retry-After, and fail-open behavior.',
      code_snippet: `HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Remaining: 0`,
      concepts: ['token bucket', 'sliding window', 'redis', 'atomic', 'lua', '429', 'retry-after', 'quota'],
      sample_answer:
        'Enforce a Token Bucket or Sliding Window Counter in Redis using atomic Lua scripts keyed by tenant tier, returning HTTP 429 with Retry-After and quota headers when exhausted. Keep an in-memory local L1 burst guard and configure a fail-open circuit breaker so a transient Redis hiccup does not take down healthy traffic.',
      follow_up: 'Compare Fixed Window vs Sliding Window Log counters under burst traffic right across a minute boundary.',
    },
    {
      id: 'sd-3',
      track: 'system_design',
      difficulty: 'senior',
      prompt: 'Design a distributed task queue with at-least-once delivery, worker crash recovery, and tenant fair scheduling.',
      prompt_ja: '少なくとも1回の配信保証（At-Least-Once）、ワーカー障害復旧、テナント間の公平なスケジューリングを備えた分散タスクキューを設計してください。',
      hint: 'Visibility timeouts / leases, heartbeats, idempotent consumers, per-tenant virtual queues, and poison-pill DLQs.',
      code_snippet: `Worker lease: BRPOPLPUSH pending -> processing (visibility_timeout=30s)
Reaper sweeps expired leases back to pending`,
      concepts: ['visibility timeout', 'lease', 'heartbeat', 'at-least-once', 'idempotent', 'fair scheduling', 'dlq', 'backpressure'],
      sample_answer:
        'Use visibility timeouts (leases) where a worker moves a job to a processing state and extends its lease via heartbeats; if the worker crashes, a reaper re-queues expired leases for at-least-once delivery. Pair with idempotent job handlers, weighted per-tenant queues to prevent noisy-neighbor starvation, and DLQs after max attempts.',
      follow_up: 'How do you prevent a single "poison pill" job that always OOMs workers from crashing every worker in the cluster?',
    },
  ],
  ai_ml: [
    {
      id: 'ai-1',
      track: 'ai_ml',
      difficulty: 'entry',
      prompt: 'How do you structure a Retrieval-Augmented Generation (RAG) pipeline and evaluate whether hallucinations are dropping?',
      prompt_ja: 'RAGパイプラインの設計方法と、ハルシネーション低減の評価手法について説明してください。',
      hint: 'Chunk size + overlap, hybrid dense/BM25 retrieval + reranking, grounded citations, and golden eval metrics (faithfulness & recall).',
      code_snippet: `chunks = splitter.split_text(doc, chunk_size=512, overlap=64)
context = hybrid_retrieve_and_rerank(query, top_k=5)`,
      concepts: ['chunking', 'embedding', 'vector', 'retrieval', 'top-k', 'grounding', 'citation', 'evaluation', 'overlap'],
      sample_answer:
        'Chunk documents cleanly with semantic boundaries and overlap, combine vector similarity with BM25 keyword search plus a cross-encoder reranker for top-k precision, enforce grounded citations with explicit abstention prompts, and measure context recall and faithfulness automatically on a versioned golden dataset.',
      follow_up: 'What failure modes appear if your chunk size is too small vs too large?',
    },
    {
      id: 'ai-2',
      track: 'ai_ml',
      difficulty: 'mid',
      prompt: 'How do you enforce reliable JSON outputs and zero-crash fallbacks when integrating external LLM APIs in production?',
      prompt_ja: '本番環境で外部LLM APIを統合する際、安定したJSON出力とフォールバック処理をどう実装しますか？',
      hint: 'Structured response_mime_type, Pydantic schema validation, x-goog-api-key header hygiene, timeouts, and deterministic fallback.',
      code_snippet: `headers = {"x-goog-api-key": api_key}  # Never put keys in ?key=...
generationConfig = {"responseMimeType": "application/json", "temperature": 0.2}`,
      concepts: ['schema', 'pydantic', 'response_mime_type', 'timeout', 'fallback', '429', 'validation', 'deterministic'],
      sample_answer:
        'Use structured output modes (responseMimeType / JSON schema), parse defensively and validate with Pydantic models, enforce strict HTTP timeouts, send credentials strictly in HTTP headers like x-goog-api-key instead of URLs, and degrade cleanly to deterministic rule engines or surface explicit 401/403/429 guidance on provider failure.',
      follow_up: 'Why is passing an API key in ?key= query parameters dangerous in production telemetry and browser history?',
    },
    {
      id: 'ai-3',
      track: 'ai_ml',
      difficulty: 'senior',
      prompt: 'How would you reduce LLM inference latency and cost by 70% in a high-volume support & evaluation platform?',
      prompt_ja: '高トラフィックなサポート／評価プラットフォームにおいて、LLM推論のレイテンシとコストを70%削減する方法を説明してください。',
      hint: 'Semantic/exact caching, model routing (tiering), prompt compression, batching, and streaming.',
      code_snippet: `1. Deterministic FAQ / Exact cache -> $0, <10ms
2. Gemini Flash / small classifier -> simple intents
3. Larger reasoning model -> complex escalations only`,
      concepts: ['caching', 'semantic cache', 'model routing', 'token', 'streaming', 'latency', 'cost', 'batch'],
      sample_answer:
        'Combine an exact + semantic Redis response cache for frequent queries, route simple classification/extraction to fast lightweight models while reserving heavier reasoning models for edge cases, trim redundant system prompt tokens, stream tokens via SSE to cut perceived TTFT latency, and batch offline evaluations.',
      follow_up: 'What risk does semantic caching introduce for personalized or authenticated user responses?',
    },
  ],
  dsa_coding: [
    {
      id: 'dsa-1',
      track: 'dsa_coding',
      difficulty: 'mid',
      prompt: 'Design and implement an O(1) LRU Cache (get and put). What data structures make both operations strictly constant time?',
      prompt_ja: 'getとputの両方をO(1)で処理するLRUキャッシュの設計と使用データ構造について説明してください。',
      hint: 'Doubly Linked List + Hash Map (or OrderedDict), dummy head/tail nodes, O(1) move-to-front and tail eviction.',
      code_snippet: `class LRUCache:
    def __init__(self, capacity: int): ...
    def get(self, key: int) -> int: ...
    def put(self, key: int, value: int) -> None: ...`,
      concepts: ['hash map', 'doubly linked list', 'o(1)', 'eviction', 'pointer', 'ordereddict', 'capacity', 'head'],
      sample_answer:
        'Pair a Hash Map (key -> node pointer) with a Doubly Linked List guarded by sentinel head and tail nodes. Hash Map provides O(1) lookup, while doubly linked prev/next pointers support O(1) node removal, move-to-front on access, and least-recently-used tail eviction when capacity is exceeded.',
      follow_up: 'How would you make this LRU Cache thread-safe without blocking concurrent readers unnecessarily?',
    },
    {
      id: 'dsa-2',
      track: 'dsa_coding',
      difficulty: 'entry',
      prompt: 'Explain the Sliding Window technique and solve finding the longest substring without repeating characters, analyzing time & space complexity.',
      prompt_ja: 'スライディングウィンドウ手法を説明し、重複文字のない最長部分文字列問題の計算量と空間計算量を解説してください。',
      hint: 'Left/right two pointers + hash map storing last seen index, jumping left pointer forward in O(n) time, O(min(n, alphabet)) space.',
      code_snippet: `last_seen = {}
left = best = 0
for right, ch in enumerate(s):
    if ch in last_seen and last_seen[ch] >= left:
        left = last_seen[ch] + 1
    last_seen[ch] = right
    best = max(best, right - left + 1)`,
      concepts: ['sliding window', 'two pointers', 'hash map', 'o(n)', 'space complexity', 'invariant', 'index', 'substring'],
      sample_answer:
        'Maintain a dynamic window [left, right] with the invariant that all characters inside are unique. Store each character’s most recent index in a hash map; when right encounters a duplicate inside the active window (last_seen[ch] >= left), advance left directly to last_seen[ch] + 1. Runs in O(n) time and O(min(n, charset)) space.',
      follow_up: 'How does this fixed-or-dynamic window idea translate directly to HTTP rate-limiting algorithms?',
    },
    {
      id: 'dsa-3',
      track: 'dsa_coding',
      difficulty: 'senior',
      prompt: 'How do you merge k sorted log streams or detect cycles in a task dependency DAG, and what are the exact time/space bounds?',
      prompt_ja: 'k個のソート済みストリームのマージ、またはタスク依存DAGの循環検出アルゴリズムと計算量を説明してください。',
      hint: 'Min-Heap of size k -> O(N log k) time; Topological Sort / Kahn’s algorithm with in-degree queue -> O(V + E).',
      code_snippet: `# Task scheduler dependency check:
# Given num_tasks and prerequisites [[a, b], ...], detect cycle & order`,
      concepts: ['min heap', 'priority queue', 'o(n log k)', 'topological sort', 'dag', 'kahn', 'in-degree', 'cycle', 'o(v+e)'],
      sample_answer:
        'For merging k sorted streams of N total items, push one element per stream into a Min-Heap of size k and repeatedly pop the minimum and push the next item from that stream in O(N log k) time and O(k) space. For a task DAG, compute vertex in-degrees and run Kahn’s BFS topological sort in O(V + E) time; if processed count < V, a cycle exists.',
      follow_up: 'When merging streams larger than RAM across machines, how do you combine external k-way merge with backpressure?',
    },
  ],
};

export const DEMO_SHOWCASE_SESSIONS = [
  {
    id: 'demo-round-2',
    session_id: 'demo-round-2',
    is_demo: true,
    candidate_name: 'Demo Candidate (Sample)',
    role_title: 'Backend Software Engineer (Python / FastAPI)',
    track: 'backend',
    difficulty: 'mid',
    language: 'en',
    question_count: 3,
    status: 'completed',
    source_mode: 'local',
    created_at: '2026-12-28T14:30:00.000Z',
    questions: [QUESTION_BANK.backend[0], QUESTION_BANK.backend[1], QUESTION_BANK.backend[2]],
    answers: [
      {
        question_id: 'be-1',
        question_prompt: QUESTION_BANK.backend[0].prompt,
        answer_text:
          'Require an Idempotency-Key header stored with a unique constraint inside a PostgreSQL transaction so retries return the original status code cleanly without duplicate POST writes.',
        code_notes: 'CREATE UNIQUE INDEX idx_idem_key ON payments(idempotency_key);',
        overall_score: 88,
        grade: 'A',
        accuracy_score: 86,
        depth_score: 84,
        clarity_score: 90,
        edge_cases_score: 92,
        matched_concepts: ['idempotency key', 'unique constraint', 'transaction', 'retry', 'status code'],
        missed_concepts: ['http', 'put'],
        feedback: 'Strong production-grade answer covering core mechanics, architectural trade-offs, and failure handling.',
        sample_answer: QUESTION_BANK.backend[0].sample_answer,
        follow_up: QUESTION_BANK.backend[0].follow_up,
        follow_up_answer: 'Expire keys after 24h TTL and acquire a short Redis lock for concurrent retries.',
        follow_up_score: 91,
        follow_up_feedback: 'Clear, decisive follow-up defense addressing interviewer edge-case constraints.',
        source: 'Alex Local Rubric Engine (Demo Showcase)',
      },
      {
        question_id: 'be-2',
        question_prompt: QUESTION_BANK.backend[1].prompt,
        answer_text:
          'Validate signed JWT Bearer tokens in a FastAPI Depends() security dependency checking expiration and role RBAC permissions, returning 401 when expired and 403 for unauthorized roles.',
        code_notes: 'current_user = Depends(require_role("admin"))',
        overall_score: 84,
        grade: 'A',
        accuracy_score: 82,
        depth_score: 80,
        clarity_score: 86,
        edge_cases_score: 88,
        matched_concepts: ['jwt', 'bearer', 'expiration', 'rbac', 'dependency', '403', '401'],
        missed_concepts: ['signature', 'refresh token'],
        feedback: 'Strong structure. Briefly mention rotating HttpOnly refresh tokens for instant revocation.',
        sample_answer: QUESTION_BANK.backend[1].sample_answer,
        follow_up: QUESTION_BANK.backend[1].follow_up,
        source: 'Alex Local Rubric Engine (Demo Showcase)',
      },
      {
        question_id: 'be-3',
        question_prompt: QUESTION_BANK.backend[2].prompt,
        answer_text:
          'Run EXPLAIN ANALYZE to catch sequential scans and N+1 ORM queries, add a composite B-Tree index matching WHERE and ORDER BY columns, and replace deep OFFSET pagination with keyset cursors.',
        code_notes: 'CREATE INDEX idx_tickets_tenant_status ON tickets(tenant_id, status, created_at DESC);',
        overall_score: 77,
        grade: 'B',
        accuracy_score: 78,
        depth_score: 79,
        clarity_score: 76,
        edge_cases_score: 74,
        matched_concepts: ['explain analyze', 'seq scan', 'n+1', 'composite index', 'pagination'],
        missed_concepts: ['connection pool', 'cache'],
        feedback: 'Solid indexing diagnosis—also inspect connection pool saturation during traffic spikes.',
        sample_answer: QUESTION_BANK.backend[2].sample_answer,
        follow_up: QUESTION_BANK.backend[2].follow_up,
        source: 'Alex Local Rubric Engine (Demo Showcase)',
      },
    ],
    proctoring_summary: {
      proctored_mode: true,
      camera_enabled: true,
      sample_count: 28,
      posture_score: 88,
      framing_score: 86,
      lighting_score: 90,
      focus_score: 100,
      tab_switches: 0,
      speaking_wpm: 134,
      filler_count: 1,
      speech_samples: 3,
      suggestions: [
        {
          category: 'Sitting Posture & Alignment',
          severity: 'good',
          title: 'Strong upright posture (88%)',
          detail: 'Steady upper-body composure and balanced shoulder alignment throughout your technical explanations.',
        },
        {
          category: 'Camera Framing & Eye Level',
          severity: 'good',
          title: 'Balanced eye-level framing (86%)',
          detail: 'Face remained well-centered in the upper-third of the frame for natural virtual eye contact.',
        },
        {
          category: 'Voice Pace & Clarity',
          severity: 'good',
          title: 'Composed vocal pace (~134 WPM · 1 fillers)',
          detail: 'Clear verbal cadence with minimal filler words while walking through architecture trade-offs.',
        },
        {
          category: 'Proctoring Integrity & Focus',
          severity: 'good',
          title: '100% window focus maintained (0 tab switches)',
          detail: 'Zero context switches away from the interview workspace during your round.',
        },
      ],
    },
  },
  {
    id: 'demo-round-1',
    session_id: 'demo-round-1',
    is_demo: true,
    candidate_name: 'Demo Candidate (Sample)',
    role_title: 'Full-Stack Engineer (React / FastAPI)',
    track: 'fullstack',
    difficulty: 'entry',
    language: 'en',
    question_count: 2,
    status: 'completed',
    source_mode: 'local',
    created_at: '2026-12-26T10:15:00.000Z',
    questions: [QUESTION_BANK.fullstack[0], QUESTION_BANK.fullstack[1]],
    answers: [
      {
        question_id: 'fs-1',
        question_prompt: QUESTION_BANK.fullstack[0].prompt,
        answer_text:
          'Check OPTIONS preflight headers and configure FastAPI CORSMiddleware with explicit allowed origins instead of wildcard "*" when credentials are true.',
        code_notes: '',
        overall_score: 71,
        grade: 'B',
        accuracy_score: 72,
        depth_score: 68,
        clarity_score: 74,
        edge_cases_score: 70,
        matched_concepts: ['cors', 'preflight', 'options', 'credentials', 'middleware', 'wildcard'],
        missed_concepts: ['access-control-allow-origin'],
        feedback: 'Solid CORS root-cause analysis. Mention custom exception handlers preserving CORS headers on 500s.',
        sample_answer: QUESTION_BANK.fullstack[0].sample_answer,
        follow_up: QUESTION_BANK.fullstack[0].follow_up,
        source: 'Alex Local Rubric Engine (Demo Showcase)',
      },
      {
        question_id: 'fs-2',
        question_prompt: QUESTION_BANK.fullstack[1].prompt,
        answer_text:
          'SSE streams unidirectional tokens over HTTP with built-in browser reconnect, whereas WebSockets open a full bidirectional socket.',
        code_notes: '',
        overall_score: 65,
        grade: 'B',
        accuracy_score: 66,
        depth_score: 62,
        clarity_score: 68,
        edge_cases_score: 64,
        matched_concepts: ['sse', 'websocket', 'unidirectional', 'bidirectional', 'http', 'reconnect'],
        missed_concepts: ['streaming'],
        feedback: 'Clear comparison—cover EventSource authentication patterns cleanly in follow-up.',
        sample_answer: QUESTION_BANK.fullstack[1].sample_answer,
        follow_up: QUESTION_BANK.fullstack[1].follow_up,
        source: 'Alex Local Rubric Engine (Demo Showcase)',
      },
    ],
    proctoring_summary: {
      proctored_mode: true,
      camera_enabled: false,
      sample_count: 0,
      posture_score: null,
      framing_score: null,
      lighting_score: null,
      focus_score: 100,
      tab_switches: 0,
      suggestions: [],
    },
  },
];
