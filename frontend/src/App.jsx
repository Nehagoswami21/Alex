import { useState, useRef } from 'react';
import { Mic, MicOff, Volume2, Play, ChevronRight, Award, Trash2, Sparkles, BookOpen } from 'lucide-react';
import { TRACKS } from './data/questions';
import { alexApi } from './services/alexApi';

const RUBRIC_BARS = [
  { key: 'accuracy_score', label: 'Concept Accuracy', color: 'from-sky-400 to-blue-500' },
  { key: 'depth_score', label: 'Depth & Trade-offs', color: 'from-indigo-400 to-violet-500' },
  { key: 'clarity_score', label: 'Structure & Clarity', color: 'from-emerald-400 to-teal-500' },
  { key: 'edge_cases_score', label: 'Edge Cases & Ops', color: 'from-amber-400 to-orange-500' },
];

function App() {
  const [track, setTrack] = useState('backend');
  const [difficulty, setDifficulty] = useState('all');
  const [language, setLanguage] = useState('en');
  const [jobDescription, setJobDescription] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [qIndex, setQIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [showSample, setShowSample] = useState(false);
  const [history, setHistory] = useState(() => alexApi.loadHistory());
  const recognitionRef = useRef(null);

  const questions = alexApi.getQuestions(track, difficulty, jobDescription);
  const currentQ = questions[qIndex % questions.length];
  const promptText = language === 'ja' && currentQ.prompt_ja ? currentQ.prompt_ja : currentQ.prompt;

  const speakPrompt = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'ja' ? 'ja-JP' : 'en-US';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice recognition requires Chrome or Edge desktop/Android browser. You can type directly below.');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    setError('');
    const rec = new SpeechRec();
    rec.lang = language === 'ja' ? 'ja-JP' : 'en-US';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .map((r) => r[0]?.transcript || '')
        .join(' ');
      if (transcript.trim()) {
        setAnswerText((prev) => `${prev ? `${prev} ` : ''}${transcript.trim()}`);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const handleEvaluate = async (overrideKey) => {
    if (!answerText.trim()) {
      setError('Speak or type your answer before running rubric evaluation.');
      return;
    }
    const activeKey = typeof overrideKey === 'string' ? overrideKey : geminiKey;
    setLoading(true);
    setError('');
    try {
      const result = await alexApi.evaluateAnswer(currentQ, answerText, activeKey);
      setEvaluation(result);
      const updated = alexApi.saveHistoryItem({
        id: Date.now(),
        track,
        question: currentQ.prompt,
        score: result.overall_score,
        grade: result.grade,
        createdAt: new Date().toLocaleTimeString(),
      });
      setHistory(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const nextQuestion = () => {
    setQIndex((i) => (i + 1) % questions.length);
    setAnswerText('');
    setEvaluation(null);
    setShowSample(false);
    setError('');
  };

  const avgScore = history.length
    ? Math.round(history.reduce((s, h) => s + h.score, 0) / history.length)
    : 0;

  return (
    <div className="spatial-bg min-h-screen text-slate-100 px-4 sm:px-6 py-5">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Floating Glass Bar */}
        <header className="spatial-glass rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-xs font-extrabold text-white border border-white/30 shadow-[0_0_18px_rgba(56,189,248,0.65)]">
              AX
            </span>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                Alex — AI Technical Interview &amp; Speaking Studio
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <p className="text-xs text-slate-400">
                  4-Axis Engineering Rubric • Web Speech Bilingual Practice
                </p>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                    geminiKey.trim()
                      ? 'border-sky-400/35 bg-sky-500/10 text-sky-300'
                      : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {geminiKey.trim()
                    ? 'Gemini Cloud AI — sends text over HTTPS'
                    : '100% Local Offline Mode — zero server lock-in'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/15 bg-white/[0.04] p-1 text-xs font-semibold">
              {[
                { id: 'en', label: 'EN' },
                { id: 'ja', label: '日本語' },
              ].map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    language === lang.id ? 'bg-sky-500/25 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Track Config & Session History */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="spatial-glass rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-white">Interview Setup</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Engineering Track</label>
                <div className="grid grid-cols-1 gap-1.5">
                  {TRACKS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTrack(t.id);
                        setQIndex(0);
                        setEvaluation(null);
                        setShowSample(false);
                      }}
                      className={`rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition ${
                        track === t.id
                          ? 'border-sky-400/60 bg-sky-500/20 text-white shadow-[0_0_16px_-4px_rgba(56,189,248,0.5)]'
                          : 'border-white/10 bg-white/[0.04] text-slate-300 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Difficulty Level</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {['all', 'entry', 'mid', 'senior'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setDifficulty(d);
                        setQIndex(0);
                        setEvaluation(null);
                      }}
                      className={`rounded-xl border py-1.5 text-[11px] font-semibold capitalize transition ${
                        difficulty === d
                          ? 'border-indigo-400/60 bg-indigo-500/25 text-white'
                          : 'border-white/10 bg-white/[0.04] text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Optional Target Job Description (prioritizes matching topics)
                </label>
                <textarea
                  rows={3}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste FastAPI, PostgreSQL, JWT, RAG, Redis..."
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-400/60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Optional Gemini API Key (header-only, never stored)
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIza... (blank uses Local Rubric)"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-sky-400/50"
                />
              </div>
            </div>

            {/* Session Analytics History */}
            <div className="spatial-glass rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="text-sky-300" size={16} />
                  <h2 className="text-sm font-bold text-white">Recent Attempts</h2>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory(alexApi.clearHistory())}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 size={12} /> Clear
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-400">Average Rubric Score</span>
                <span className="font-extrabold text-sky-300">
                  {avgScore}% ({history.length} answered)
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {history.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-200 truncate">{item.question}</p>
                      <p className="text-[10px] text-slate-400 uppercase">{item.track} • {item.createdAt}</p>
                    </div>
                    <span className="shrink-0 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 font-bold text-sky-300">
                      {item.grade} ({item.score}%)
                    </span>
                  </div>
                ))}
                {history.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-3">
                    Answer a prompt to build your evaluation transcript.
                  </p>
                )}
              </div>
            </div>
          </aside>

          {/* Right Stage: Interview Prompt, Voice Composer & Rubric Scorecard */}
          <main className="lg:col-span-8 space-y-5">
            {/* Active Question Card */}
            <div className="spatial-glass rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="alex-orb flex h-11 w-11 items-center justify-center rounded-full border border-sky-400/50 bg-gradient-to-br from-sky-500/25 to-indigo-600/25 text-sky-300">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      Question {(qIndex % questions.length) + 1} of {questions.length} • {currentQ.difficulty}
                    </span>
                    <p className="text-xs text-slate-400">Alex Senior Technical Interviewer</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakPrompt(promptText)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-sky-300 hover:border-sky-400/50"
                  >
                    <Volume2 size={14} /> Listen
                  </button>
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Next Prompt <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <p className="text-base sm:text-lg font-bold text-white leading-relaxed">
                {promptText}
              </p>

              {/* Answer Input + Voice Mic */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Your Technical Explanation</span>
                  <span>{(answerText.match(/\b\w+\b/g) || []).length} words</span>
                </div>
                <textarea
                  rows={5}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Structure your answer: Core mechanism -> Trade-offs / Scaling -> Failure & Edge cases..."
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder-slate-400 outline-none focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
                />

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200 space-y-2"
                  >
                    <p>{error}</p>
                    {error.includes('Gemini') && (
                      <button
                        type="button"
                        onClick={() => {
                          setGeminiKey('');
                          handleEvaluate('');
                        }}
                        className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200"
                      >
                        Switch to Local Offline Mode
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                      listening
                        ? 'border-rose-400/60 bg-rose-500/25 text-white'
                        : 'border-white/15 bg-white/[0.06] text-slate-200 hover:border-sky-400/50'
                    }`}
                  >
                    {listening ? <MicOff size={15} /> : <Mic size={15} />}
                    {listening ? 'Stop Mic Recording' : 'Speak Answer (Mic)'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEvaluate()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 px-6 py-2.5 text-sm font-semibold text-white border border-white/25 shadow-[0_6px_22px_-4px_rgba(56,189,248,0.6)] hover:brightness-110 disabled:opacity-50"
                  >
                    <Play size={15} />
                    {loading ? 'Evaluating...' : 'Evaluate Answer'}
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Axis Rubric Evaluation Card */}
            {evaluation && (
              <div className="spatial-glass rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-white">4-Axis Engineering Rubric</h2>
                    <p className="text-xs text-slate-400">{evaluation.source}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl border border-sky-400/45 bg-sky-500/15 px-3.5 py-1.5 text-lg font-extrabold text-sky-300">
                      Grade {evaluation.grade} • {evaluation.overall_score}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {RUBRIC_BARS.map((bar) => (
                    <div key={bar.key} className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-200">{bar.label}</span>
                        <span className="font-bold text-sky-300">{evaluation[bar.key]}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${bar.color}`}
                          style={{ width: `${evaluation[bar.key]}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-2">
                  <p className="text-xs font-bold text-white">Interviewer Feedback</p>
                  <p className="text-sm text-slate-200">{evaluation.feedback}</p>
                  <p className="text-xs text-amber-300 pt-1">
                    <strong>Follow-up Probe:</strong> {evaluation.follow_up}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-300 mb-1.5">
                      Covered Key Concepts ({evaluation.matched_concepts.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {evaluation.matched_concepts.map((c) => (
                        <span key={c} className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-200">
                          ✓ {c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-amber-300 mb-1.5">
                      Concepts to Strengthen ({evaluation.missed_concepts.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {evaluation.missed_concepts.map((c) => (
                        <span key={c} className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] text-amber-200">
                          + {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowSample((s) => !s)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white"
                  >
                    <BookOpen size={14} />
                    {showSample ? 'Hide Senior Reference Answer' : 'View Senior Reference Answer'}
                  </button>
                  {showSample && (
                    <div className="mt-2.5 rounded-xl border border-sky-400/30 bg-sky-500/10 p-3.5 text-xs leading-relaxed text-slate-200">
                      {evaluation.sample_answer}
                    </div>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
