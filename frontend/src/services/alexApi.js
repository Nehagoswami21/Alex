import { DEMO_SHOWCASE_SESSIONS, QUESTION_BANK, TRACKS } from '../data/questions';
import { generateResumeQuestions, parseResumeProfile } from '../utils/resumeParser';

const API_BASE = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');
const SESSIONS_KEY = 'alex_sessions_v2';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const CONCEPT_SYNONYMS = {
  'idempotency key': ['idempotency', 'unique key', 'request id', 'dedupe', 'deduplicate', 'unique token'],
  'unique constraint': ['unique index', 'primary key', 'prevent duplicate', 'db constraint'],
  transaction: ['atomic', 'acid', 'commit', 'rollback'],
  'explain analyze': ['query plan', 'execution plan', 'explain plan', 'slow query'],
  'composite index': ['multi-column index', 'compound index', 'covering index'],
  pagination: ['cursor', 'keyset', 'offset limit', 'page size'],
  'exponential backoff': ['backoff', 'double the delay', 'increasing delay', 'wait longer'],
  'dead-letter': ['dlq', 'dead letter', 'failed queue', 'poison queue'],
  'token bucket': ['rate limit', 'leaky bucket', 'refill rate'],
  'sliding window': ['rolling window', 'moving window', 'time window'],
  chunking: ['split text', 'chunks', 'split document', 'segment'],
  grounding: ['hallucinat', 'evidence', 'source context', 'abstain'],
  'doubly linked list': ['linked list', 'prev and next', 'prev pointer', 'next pointer'],
  'hash map': ['dictionary', 'dict', 'hashmap', 'hash table'],
  hmac: ['shared secret', 'webhook secret', 'verify signature', 'sha256'],
  rbac: ['role', 'admin role', 'permission', 'access control', 'authorization'],
  '401': ['unauthorized', 'unauthenticated', 'missing token', 'invalid token'],
  '403': ['forbidden', 'access denied', 'permission denied'],
  '429': ['too many requests', 'rate limited', 'throttled'],
  'event loop': ['single thread', 'main thread', 'non-blocking', 'async loop'],
  blocking: ['synchronous', 'stalls', 'freezes', 'blocks thread'],
  'expand and contract': ['dual write', 'backward compatible', 'two step migration'],
  abortcontroller: ['cancel request', 'abort fetch', 'stale request'],
  httponly: ['http only', 'not readable by js', 'xss safe'],
};

function matchesConcept(concept, lowerText) {
  const candidates = [concept, ...(CONCEPT_SYNONYMS[concept.toLowerCase()] || [])];
  return candidates.some((term) =>
    new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}([^a-z0-9]|$)`, 'i').test(lowerText)
  );
}

export function computeVerdict(avgScore) {
  if (avgScore >= 85) return 'Strong Hire';
  if (avgScore >= 72) return 'Hire';
  if (avgScore >= 58) return 'Lean Hire';
  return 'Needs Practice';
}

export function getAllQuestionsFlat() {
  return Object.values(QUESTION_BANK).flat();
}

export function selectQuestionsLocally({
  track = 'backend',
  difficulty = 'all',
  question_count = 5,
  job_description = '',
  resume_text = '',
  focus_concepts = [],
} = {}) {
  let pool =
    track === 'all' || !QUESTION_BANK[track]
      ? getAllQuestionsFlat()
      : [...QUESTION_BANK[track]];

  if (difficulty && difficulty !== 'all') {
    const exact = pool.filter((q) => q.difficulty === difficulty);
    if (exact.length >= Math.min(question_count, 2)) {
      pool = exact;
    } else if (exact.length) {
      const rest = pool.filter((q) => q.difficulty !== difficulty);
      pool = [...exact, ...rest];
    }
  }

  const contextLower = `${job_description || ''} ${resume_text || ''}`.toLowerCase();
  const focusSet = (focus_concepts || []).map((c) => c.toLowerCase());

  if (contextLower.trim() || focusSet.length) {
    pool.sort((a, b) => {
      const score = (q) => {
        const focusHits = q.concepts.filter((c) => focusSet.includes(c.toLowerCase())).length * 3;
        const ctxHits = q.concepts.filter((c) => contextLower.includes(c.toLowerCase())).length;
        return focusHits + ctxHits;
      };
      return score(b) - score(a);
    });
  }

  return pool.slice(0, Math.max(1, Math.min(Number(question_count) || 5, pool.length)));
}

export function evaluateDeterministic(question, answerText, codeNotes = '', language = 'en') {
  const combined = `${answerText || ''}\n${codeNotes || ''}`.trim();
  const lower = combined.toLowerCase();
  const concepts = question.concepts || [];

  const matched = concepts.filter((c) => matchesConcept(c, lower));
  const missed = concepts.filter((c) => !matched.includes(c));

  const words = (combined.match(/\b\w+\b/g) || []).length;
  const coverage = concepts.length ? matched.length / concepts.length : 0.5;
  const isTooBrief = words < 12;

  const accuracy_score = Math.min(
    100,
    Math.max(15, Math.round((isTooBrief ? 15 : 24) + coverage * 76))
  );
  const hasTradeoffs = /(latency|tradeoff|trade-off|scale|because|compare|ms|fail|retry|o\(1\)|o\(n)/i.test(lower);
  const depth_score = Math.min(
    100,
    Math.max(18, Math.round((isTooBrief ? 18 : 28) + Math.min(words, 95) * 0.54 + (hasTradeoffs ? 16 : 0)))
  );
  const sentences = (answerText || '').split(/[.!?]+/).filter((s) => s.trim()).length;
  const codeBonus = (codeNotes || '').trim().length >= 20 ? 10 : 0;
  const clarity_score = Math.min(
    100,
    Math.max(22, Math.round((isTooBrief ? 24 : 36) + Math.min(sentences, 5) * 10 + (words >= 25 ? 10 : 0) + codeBonus))
  );
  const hasEdges = /(error|timeout|fallback|401|403|429|concurrent|duplicate|edge|security|dead-letter|dlq|lock)/i.test(lower);
  const edge_cases_score = Math.min(
    100,
    Math.max(15, Math.round((isTooBrief ? 18 : 30) + coverage * 44 + (hasEdges ? 26 : 0)))
  );

  const overall_score = Math.round(
    accuracy_score * 0.4 + depth_score * 0.25 + clarity_score * 0.15 + edge_cases_score * 0.2
  );
  const grade = overall_score >= 90 ? 'S' : overall_score >= 80 ? 'A' : overall_score >= 65 ? 'B' : 'C';

  const missedSummary = missed.slice(0, 3).join(', ') || 'failure recovery and scaling constraints';
  const matchedSummary = matched.slice(0, 3).join(', ');
  let feedback;

  if (language === 'ja') {
    if (overall_score >= 82) {
      feedback = `丁寧かつ的確なご回答です。設計意図とトレードオフが明確に整理されています。${
        missed.length ? `さらなる完成度向上のため、${missed.slice(0, 2).join('・')}についても言及いただくと盤石です。` : ''
      }`;
    } else if (overall_score >= 60) {
      feedback = `ご回答ありがとうございます。${
        matchedSummary ? `${matchedSummary}などの要点は適切に押さえられています。` : '基本的な方向性は適切です。'
      }一方で率直に申し上げますと、より高い評価には${missedSummary}や本番障害時の考慮を具体的に補足いただく必要がございます。`;
    } else {
      feedback = `ご回答ありがとうございます。率直に申し上げて、現時点では技術面接の基準に対して説明が短く、${missedSummary}といった中核要素が不足しています。具体的な設計手順と例外処理まで順を追ってご説明ください。`;
    }
  } else if (overall_score >= 82) {
    feedback = `Thank you—well structured and thorough. You explained core mechanisms and production safeguards clearly.${
      missed.length ? ` To polish this even further, briefly touch on ${missed.slice(0, 2).join(', ')}.` : ''
    }`;
  } else if (overall_score >= 60) {
    feedback = `Thank you for the response—${
      matchedSummary ? `you covered solid points (${matchedSummary}). ` : 'you have a workable starting point. '
    }Candidly, to meet a strong-hire bar, your explanation needs deeper detail on ${missedSummary} and concrete reliability trade-offs.`;
  } else {
    feedback = `Thank you for answering. To be completely honest, this response is too brief for a real engineering interview and misses key mechanisms such as ${missedSummary}. Please walk step-by-step through the design and failure handling.`;
  }

  return {
    overall_score,
    grade,
    accuracy_score,
    depth_score,
    clarity_score,
    edge_cases_score,
    matched_concepts: matched,
    missed_concepts: missed.slice(0, 5),
    feedback,
    sample_answer: question.sample_answer,
    follow_up: language === 'ja' && question.prompt_ja ? `${question.follow_up}` : question.follow_up,
    source: 'Alex Local Rubric Engine (Free Offline Mode)',
  };
}

function readLocalSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (raw === null) {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(DEMO_SHOWCASE_SESSIONS));
      return [...DEMO_SHOWCASE_SESSIONS];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalSessions(list) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // Ignore storage quota issues
  }
}

function buildLocalReport(session) {
  const answers = session.answers || [];
  const count = answers.length;
  const avg = (key) => (count ? Math.round(answers.reduce((acc, a) => acc + (a[key] || 0), 0) / count) : 0);
  const average_score = avg('overall_score');
  const axes = {
    accuracy_score: avg('accuracy_score'),
    depth_score: avg('depth_score'),
    clarity_score: avg('clarity_score'),
    edge_cases_score: avg('edge_cases_score'),
  };

  const weakMap = new Map();
  for (const a of answers) {
    for (const c of a.missed_concepts || []) {
      weakMap.set(c, (weakMap.get(c) || 0) + 1);
    }
  }
  const weak_topics = [...weakMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([concept, mentions]) => ({ concept, mentions }));

  const verdict = count ? computeVerdict(average_score) : 'In Progress';
  const trackLabel = TRACKS.find((t) => t.id === session.track)?.short || session.track;
  const summary = count
    ? `Completed ${count}/${session.questions.length} prompts in ${trackLabel} (${average_score}% composite · ${verdict}).`
    : 'Session started—submit answers to generate your engineering report card.';

  return {
    session: {
      id: session.id,
      is_demo: Boolean(session.is_demo),
      candidate_name: session.candidate_name,
      role_title: session.role_title,
      track: session.track,
      difficulty: session.difficulty,
      language: session.language,
      question_count: session.question_count,
      proctored_mode: Boolean(session.proctored_mode),
      status: session.status,
      created_at: session.created_at,
    },
    questions: session.questions,
    answers,
    average_score,
    axes,
    weak_topics,
    proctoring: session.proctoring_summary || null,
    verdict,
    summary,
  };
}

let backendReachableCache = null;
let healthCheckPromise = null;

async function isBackendAvailable() {
  if (import.meta.env?.MODE === 'test' && !API_BASE) {
    return false;
  }
  if (backendReachableCache !== null) return backendReachableCache;
  if (healthCheckPromise) return healthCheckPromise;

  healthCheckPromise = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 900);
      const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        backendReachableCache = false;
        return false;
      }
      const data = await res.json();
      backendReachableCache = Boolean(data?.status === 'ok' && data?.total_questions);
      return backendReachableCache;
    } catch {
      backendReachableCache = false;
      return false;
    } finally {
      healthCheckPromise = null;
    }
  })();

  return healthCheckPromise;
}

export const alexApi = {
  async checkHealth() {
    const online = await isBackendAvailable();
    return online
      ? { connected: true, mode: 'FastAPI + SQLite' }
      : { connected: false, mode: 'Offline Engine' };
  },

  async createSession(payload) {
    const normalized = {
      candidate_name: (payload.candidate_name || 'Candidate').trim() || 'Candidate',
      role_title: (payload.role_title || 'Software Engineer').trim() || 'Software Engineer',
      track: payload.track || 'backend',
      difficulty: payload.difficulty || 'all',
      language: payload.language || 'en',
      question_count: Number(payload.question_count) || 5,
      job_description: payload.job_description || '',
      resume_text: payload.resume_text || '',
      focus_concepts: payload.focus_concepts || [],
      proctored_mode: Boolean(payload.proctored_mode),
    };

    const resumeQs =
      payload.resume_interview_mode && normalized.resume_text.trim().length >= 25
        ? generateResumeQuestions(
            normalized.resume_text,
            parseResumeProfile(normalized.resume_text),
            {
              question_count: normalized.question_count,
              job_description: normalized.job_description,
            }
          )
        : null;

    if (await isBackendAvailable()) {
      try {
        const res = await fetch(`${API_BASE}/api/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(normalized),
        });
        if (res.ok) {
          const data = await res.json();
          return {
            ...data,
            questions: resumeQs?.length ? resumeQs : data.questions,
            id: data.session_id,
            source_mode: 'backend',
            answers: [],
            created_at: new Date().toISOString(),
          };
        }
      } catch {
        // Fallback to local engine seamlessly
      }
    }

    const questions = resumeQs?.length ? resumeQs : selectQuestionsLocally(normalized);
    const id = `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const session = {
      id,
      session_id: id,
      ...normalized,
      question_count: questions.length,
      status: 'in_progress',
      questions,
      answers: [],
      source_mode: 'local',
      created_at: new Date().toISOString(),
    };
    writeLocalSessions([session, ...readLocalSessions()]);
    return session;
  },

  async submitAnswer(session, { question, answer_text, code_notes = '', customGeminiKey = '' }) {
    const cleanKey = (customGeminiKey || '').trim();

    if (session?.source_mode === 'backend') {
      const res = await fetch(`${API_BASE}/api/sessions/${session.session_id}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(cleanKey ? { 'x-gemini-api-key': cleanKey } : {}),
        },
        body: JSON.stringify({
          question_id: question.id,
          answer_text,
          code_notes,
          ...(String(question.id).startsWith('res-') ? { question_override: question } : {}),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Backend evaluation failed (HTTP ${res.status})`);
      }
      return await res.json();
    }

    const lang = session?.language === 'ja' ? 'ja' : 'en';
    let result;
    if (cleanKey && !cleanKey.startsWith('your_')) {
      const url =
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
      const toneNote =
        lang === 'ja'
          ? 'Use polite, respectful Japanese (Keigo / です・ます) for feedback and follow_up.'
          : 'Use polite, respectful, and professional English for feedback and follow_up.';
      const prompt = `Evaluate this engineering interview response honestly, politely, and candidly (never flatter vague or brief answers; clearly note both strengths and concrete technical gaps). ${toneNote} Return ONLY JSON with keys overall_score, accuracy_score, depth_score, clarity_score, edge_cases_score (0-100 ints), feedback (2 sentences), follow_up (1 polite question).\nQuestion: ${question.prompt}\nAnswer: ${answer_text}\nCode/Design Notes: ${code_notes || 'None'}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.25 },
        }),
      });
      if (!resp.ok) {
        if (resp.status === 401 || resp.status === 403) {
          throw new Error(
            `Invalid or unauthorized Gemini key (HTTP ${resp.status}). Switch to Free Offline Mode below.`
          );
        }
        if (resp.status === 429) {
          throw new Error('Gemini API rate limit reached (HTTP 429). Switch to Free Offline Mode below.');
        }
        throw new Error(`Gemini Cloud AI error (HTTP ${resp.status}). Switch to Free Offline Mode below.`);
      }
      const body = await resp.json();
      const raw = body?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const parsed = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
      const base = evaluateDeterministic(question, answer_text, code_notes, lang);
      const overall = Number(parsed.overall_score ?? base.overall_score);
      result = {
        ...base,
        overall_score: overall,
        grade: overall >= 90 ? 'S' : overall >= 80 ? 'A' : overall >= 65 ? 'B' : 'C',
        accuracy_score: Number(parsed.accuracy_score ?? base.accuracy_score),
        depth_score: Number(parsed.depth_score ?? base.depth_score),
        clarity_score: Number(parsed.clarity_score ?? base.clarity_score),
        edge_cases_score: Number(parsed.edge_cases_score ?? base.edge_cases_score),
        feedback: parsed.feedback || base.feedback,
        follow_up: parsed.follow_up || base.follow_up,
        source: 'Gemini 2.5 Flash Rubric',
      };
    } else {
      result = evaluateDeterministic(question, answer_text, code_notes, lang);
    }

    const answerEntry = {
      question_id: question.id,
      question_prompt: question.prompt,
      answer_text,
      code_notes,
      ...result,
      created_at: new Date().toISOString(),
    };

    const sessions = readLocalSessions();
    const idx = sessions.findIndex((s) => s.id === session.session_id);
    if (idx !== -1) {
      const existing = sessions[idx].answers || [];
      const qIdx = existing.findIndex((a) => a.question_id === question.id);
      if (qIdx !== -1) existing[qIdx] = answerEntry;
      else existing.push(answerEntry);
      sessions[idx] = { ...sessions[idx], answers: existing };
      writeLocalSessions(sessions);
    }

    return result;
  },

  async submitFollowUp(session, { question, follow_up_answer, currentEval }) {
    const clean = (follow_up_answer || '').trim();
    const lower = clean.toLowerCase();
    const baseWords = (clean.match(/\b\w+\b/g) || []).length;
    const probeTerms = (question?.follow_up || '')
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length >= 4);
    const matchesProbe = probeTerms.filter((t) => lower.includes(t)).length;
    const hasDepth = /(because|tradeoff|trade-off|ttl|expire|lock|latency|queue|jitter|timeout|cache|scale|429|401|403|pii|index|o\(1\))/i.test(
      lower
    );
    const follow_up_score = Math.min(
      100,
      Math.max(40, Math.round(45 + Math.min(baseWords, 40) * 0.8 + matchesProbe * 6 + (hasDepth ? 18 : 0)))
    );
    const lang = session?.language === 'ja' ? 'ja' : 'en';
    const follow_up_feedback =
      lang === 'ja'
        ? follow_up_score >= 80
          ? '的確で論理的な補足ご説明です。エッジケースへの配慮が十分になされています。'
          : 'ご回答ありがとうございます。率直に申し上げますと、遅延・障害復旧・セキュリティ面の根拠をさらに明確にしていただくとより説得力が増します。'
        : follow_up_score >= 80
          ? 'Thank you—clear, decisive follow-up defense addressing interviewer edge-case constraints.'
          : 'Thank you for the attempt. Candidly, tie your rationale more explicitly to latency, failure recovery, or security trade-offs.';

    const bonus = follow_up_score >= 80 ? 6 : follow_up_score >= 65 ? 3 : 1;
    const boostedScore = Math.min(100, (currentEval?.overall_score || 60) + bonus);
    const updatedEval = {
      ...currentEval,
      overall_score: boostedScore,
      grade: boostedScore >= 90 ? 'S' : boostedScore >= 80 ? 'A' : boostedScore >= 65 ? 'B' : 'C',
      follow_up_answer: clean,
      follow_up_score,
      follow_up_feedback,
    };

    const sessions = readLocalSessions();
    const idx = sessions.findIndex((s) => s.id === session?.session_id);
    if (idx !== -1) {
      const existing = sessions[idx].answers || [];
      const qIdx = existing.findIndex((a) => a.question_id === question.id);
      if (qIdx !== -1) {
        existing[qIdx] = { ...existing[qIdx], ...updatedEval };
        sessions[idx] = { ...sessions[idx], answers: existing };
        writeLocalSessions(sessions);
      }
    }
    return updatedEval;
  },

  async completeSession(session, proctoringSummary = null) {
    if (session?.source_mode === 'backend') {
      const res = await fetch(`${API_BASE}/api/sessions/${session.session_id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proctoring_summary: proctoringSummary || {} }),
      });
      if (res.ok) return await res.json();
    }

    const sessions = readLocalSessions();
    const idx = sessions.findIndex((s) => s.id === session.session_id);
    if (idx !== -1) {
      sessions[idx] = {
        ...sessions[idx],
        status: 'completed',
        proctoring_summary: proctoringSummary || sessions[idx].proctoring_summary || null,
      };
      writeLocalSessions(sessions);
      return buildLocalReport(sessions[idx]);
    }
    return buildLocalReport({
      ...session,
      status: 'completed',
      proctoring_summary: proctoringSummary,
    });
  },

  async getSessionReport(sessionId) {
    if (
      !String(sessionId).startsWith('local-') &&
      !String(sessionId).startsWith('demo-') &&
      (await isBackendAvailable())
    ) {
      const res = await fetch(`${API_BASE}/api/sessions/${sessionId}`);
      if (res.ok) return await res.json();
    }
    const found = readLocalSessions().find((s) => s.id === sessionId);
    return found ? buildLocalReport(found) : null;
  },

  async listSessions() {
    const local = readLocalSessions().map((s) => {
      const answers = s.answers || [];
      const avg = answers.length
        ? Math.round(answers.reduce((acc, a) => acc + (a.overall_score || 0), 0) / answers.length)
        : 0;
      return {
        id: s.id,
        is_demo: Boolean(s.is_demo),
        candidate_name: s.candidate_name,
        role_title: s.role_title,
        track: s.track,
        difficulty: s.difficulty,
        language: s.language,
        question_count: s.question_count,
        status: s.status,
        created_at: s.created_at,
        answer_count: answers.length,
        avg_score: avg,
      };
    });

    if (await isBackendAvailable()) {
      try {
        const res = await fetch(`${API_BASE}/api/sessions`);
        if (res.ok) {
          const remote = await res.json();
          const ids = new Set(remote.map((r) => r.id));
          return [...remote, ...local.filter((l) => !ids.has(l.id))];
        }
      } catch {
        // Ignore and return local
      }
    }
    return local;
  },

  async deleteSession(sessionId) {
    if (
      !String(sessionId).startsWith('local-') &&
      !String(sessionId).startsWith('demo-') &&
      (await isBackendAvailable())
    ) {
      await fetch(`${API_BASE}/api/sessions/${sessionId}`, { method: 'DELETE' }).catch(() => {});
    }
    const filtered = readLocalSessions().filter((s) => s.id !== sessionId);
    writeLocalSessions(filtered);
    return this.listSessions();
  },

  async clearDemoSessions() {
    const remaining = readLocalSessions().filter((s) => !s.is_demo);
    writeLocalSessions(remaining);
    return this.listSessions();
  },

  async loadDemoSessions() {
    const nonDemo = readLocalSessions().filter((s) => !s.is_demo);
    writeLocalSessions([...nonDemo, ...DEMO_SHOWCASE_SESSIONS]);
    return this.listSessions();
  },

  async getAnalytics() {
    if (await isBackendAvailable()) {
      try {
        const res = await fetch(`${API_BASE}/api/analytics`);
        if (res.ok) return await res.json();
      } catch {
        // Fall back locally
      }
    }

    const sessions = readLocalSessions();
    const allAnswers = sessions.flatMap((s) => s.answers || []);
    const count = allAnswers.length;
    const avg = (key) =>
      count ? Math.round((allAnswers.reduce((acc, a) => acc + (a[key] || 0), 0) / count) * 10) / 10 : 0;

    return {
      sessions: sessions.length,
      answers: count,
      avg_score: avg('overall_score'),
      avg_accuracy: avg('accuracy_score'),
      avg_depth: avg('depth_score'),
      avg_clarity: avg('clarity_score'),
      avg_edge_cases: avg('edge_cases_score'),
    };
  },

  exportReportMarkdown(report) {
    if (!report) return;
    const lines = [
      `# Alex Interview Report Card — ${report.session.candidate_name}`,
      `- **Role:** ${report.session.role_title}`,
      `- **Track:** ${report.session.track} | **Difficulty:** ${report.session.difficulty}`,
      `- **Verdict:** ${report.verdict} (${report.average_score}%)`,
      `- **Date:** ${new Date(report.session.created_at).toLocaleString()}`,
      '',
      ...(report.proctoring
        ? [
            '## Camera Posture & Proctoring Coach',
            `- Camera Active: ${report.proctoring.camera_enabled ? 'Yes' : 'Checklist Only'} | Window Focus: ${report.proctoring.focus_score}% (${report.proctoring.tab_switches} tab switches)`,
            ...(report.proctoring.camera_enabled
              ? [
                  `- Posture Alignment: ${report.proctoring.posture_score}% | Framing: ${report.proctoring.framing_score}% | Lighting: ${report.proctoring.lighting_score}%`,
                ]
              : []),
            ...(report.proctoring.speaking_wpm
              ? [`- Speaking Pace: ${report.proctoring.speaking_wpm} WPM | Verbal Fillers: ${report.proctoring.filler_count || 0}`]
              : []),
            ...(report.proctoring.suggestions || []).map(
              (s) => `- **${s.title}:** ${s.detail}`
            ),
            '',
          ]
        : []),
      '## 4-Axis Rubric Scores',
      `- Concept Accuracy: ${report.axes.accuracy_score}%`,
      `- Depth & Trade-offs: ${report.axes.depth_score}%`,
      `- Structure & Clarity: ${report.axes.clarity_score}%`,
      `- Edge Cases & Ops: ${report.axes.edge_cases_score}%`,
      '',
      '## Weak Concepts Study Plan',
      report.weak_topics.length
        ? report.weak_topics.map((w) => `- \`${w.concept}\` (missed ${w.mentions}x)`).join('\n')
        : '- No critical weak concepts detected.',
      '',
      '## Q&A Transcript',
      ...report.answers.flatMap((a, i) => [
        `### Q${i + 1}: ${a.question_prompt}`,
        `- **Score:** ${a.overall_score}% (Grade ${a.grade}) — *${a.source}*`,
        `- **Response:** ${a.answer_text}`,
        ...(a.code_notes ? [`- **Code / Design Notes:**\n\`\`\`\n${a.code_notes}\n\`\`\``] : []),
        `- **Feedback:** ${a.feedback}`,
        `- **Follow-up Probe:** ${a.follow_up}`,
        ...(a.follow_up_answer
          ? [`- **Follow-up Defense (${a.follow_up_score}%):** ${a.follow_up_answer} — *${a.follow_up_feedback}*`]
          : []),
        '',
      ]),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alex-report-${report.session.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  },

  exportReportJson(report) {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alex-report-${report.session.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
