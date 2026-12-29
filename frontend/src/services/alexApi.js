import { QUESTION_BANK } from '../data/questions';

const API_URL = import.meta.env?.VITE_API_URL || '';
const HISTORY_KEY = 'alex_interview_history';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const evaluateDeterministic = (question, answerText) => {
  const text = (answerText || '').trim();
  const lower = text.toLowerCase();
  const concepts = question.concepts || [];

  const matched = concepts.filter((c) =>
    new RegExp(`(^|[^a-z0-9])${escapeRegex(c)}([^a-z0-9]|$)`, 'i').test(lower)
  );
  const missed = concepts.filter((c) => !matched.includes(c));

  const words = (text.match(/\b\w+\b/g) || []).length;
  const coverage = concepts.length ? matched.length / concepts.length : 0.5;

  const accuracy_score = Math.min(100, Math.max(20, Math.round(25 + coverage * 75)));
  const hasTradeoffs = /(latency|tradeoff|trade-off|scale|because|compare|ms|fail|retry)/i.test(lower);
  const depth_score = Math.min(
    100,
    Math.max(25, Math.round(30 + Math.min(words, 90) * 0.55 + (hasTradeoffs ? 15 : 0)))
  );
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim()).length;
  const clarity_score = Math.min(
    100,
    Math.max(30, Math.round(40 + Math.min(sentences, 5) * 10 + (words >= 25 ? 10 : 0)))
  );
  const hasEdges = /(error|timeout|fallback|401|403|429|concurrent|duplicate|edge|security)/i.test(lower);
  const edge_cases_score = Math.min(
    100,
    Math.max(20, Math.round(35 + coverage * 40 + (hasEdges ? 25 : 0)))
  );

  const overall_score = Math.round(
    accuracy_score * 0.4 + depth_score * 0.25 + clarity_score * 0.15 + edge_cases_score * 0.2
  );
  const grade = overall_score >= 90 ? 'S' : overall_score >= 80 ? 'A' : overall_score >= 65 ? 'B' : 'C';

  let feedback;
  if (overall_score >= 80) {
    feedback = 'Strong engineering answer covering core mechanisms, trade-offs, and production safeguards.';
  } else if (overall_score >= 60) {
    feedback = `Solid foundation. To reach senior-level depth, explicitly discuss ${missed.slice(0, 3).join(', ') || 'edge cases and failure modes'}.`;
  } else {
    feedback = `Brief answer—expand with concrete architecture details and mention ${missed.slice(0, 4).join(', ') || 'core implementation concepts'}.`;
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
    follow_up: question.follow_up,
    source: 'Alex Local Rubric Engine (Free Offline Mode)',
  };
};

export const alexApi = {
  getQuestions(track, difficulty = 'all', jd = '') {
    let pool = [...(QUESTION_BANK[track] || QUESTION_BANK.backend)];
    if (difficulty && difficulty !== 'all') {
      const filtered = pool.filter((q) => q.difficulty === difficulty);
      if (filtered.length) pool = filtered;
    }
    const jdLower = (jd || '').toLowerCase();
    if (jdLower) {
      pool.sort((a, b) => {
        const scoreA = a.concepts.filter((c) => jdLower.includes(c)).length;
        const scoreB = b.concepts.filter((c) => jdLower.includes(c)).length;
        return scoreB - scoreA;
      });
    }
    return pool;
  },

  async evaluateAnswer(question, answerText, customGeminiKey = '') {
    const cleanKey = (customGeminiKey || '').trim();
    if (API_URL) {
      try {
        const sRes = await fetch(`${API_URL}/api/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ track: 'backend', difficulty: 'all' }),
        });
        if (sRes.ok) {
          const { session_id } = await sRes.json();
          const aRes = await fetch(`${API_URL}/api/sessions/${session_id}/answer`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(cleanKey ? { 'x-gemini-api-key': cleanKey } : {}),
            },
            body: JSON.stringify({ question_id: question.id, answer_text: answerText }),
          });
          if (aRes.ok) return await aRes.json();
        }
      } catch {
        // Fall through to browser mode cleanly
      }
    }

    if (cleanKey && !cleanKey.startsWith('your_')) {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
      const prompt = `Evaluate this engineering interview response strictly and return ONLY JSON with overall_score, accuracy_score, depth_score, clarity_score, edge_cases_score (0-100), feedback (2 sentences), follow_up (1 question).\nQuestion: ${question.prompt}\nAnswer: ${answerText}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
        }),
      });
      if (!resp.ok) {
        if (resp.status === 401 || resp.status === 403) {
          throw new Error(`Invalid or unauthorized Gemini key (HTTP ${resp.status}). Switch to Local Offline Mode below.`);
        }
        if (resp.status === 429) {
          throw new Error('Gemini API rate limit reached (HTTP 429). Switch to Local Offline Mode below.');
        }
        throw new Error(`Gemini Cloud AI failed (HTTP ${resp.status}). Switch to Local Offline Mode below.`);
      }
      const body = await resp.json();
      const raw = body?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const parsed = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
      const base = evaluateDeterministic(question, answerText);
      const overall = Number(parsed.overall_score ?? base.overall_score);
      return {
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
    }

    return evaluateDeterministic(question, answerText);
  },

  loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveHistoryItem(item) {
    const list = [item, ...this.loadHistory()].slice(0, 20);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage errors
    }
    return list;
  },

  clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
    return [];
  },
};
