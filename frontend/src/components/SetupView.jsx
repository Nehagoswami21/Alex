import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Cpu,
  FileUp,
  KeyRound,
  Languages,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { DEMO_PROFILE, TRACKS } from '../data/questions';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { extractTextFromResumeFile, parseResumeProfile } from '../utils/resumeParser';

export default function SetupView({
  config,
  onChange,
  language,
  onLanguageChange,
  customGeminiKey,
  onKeyChange,
  onStart,
  loading,
  focusConcepts,
  onClearFocusConcepts,
  recentSessionsCount,
  hasSampleReport,
  onViewSampleReport,
  onGoAnalytics,
}) {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeError, setResumeError] = useState('');
  const [parsingResume, setParsingResume] = useState(false);
  const fileInputRef = useRef(null);

  const parsedResume = useMemo(
    () => parseResumeProfile(config.resume_text),
    [config.resume_text]
  );

  const updateField = (field, value) => {
    onChange({ ...config, [field]: value });
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingResume(true);
    setResumeError('');
    try {
      const extracted = await extractTextFromResumeFile(file);
      const profile = parseResumeProfile(extracted);
      setResumeFileName(file.name);
      onChange({
        ...config,
        resume_text: extracted,
        candidate_name: config.candidate_name.trim() || profile.candidate_name || config.candidate_name,
        role_title: config.role_title.trim() || profile.inferred_role || config.role_title,
        track: profile.inferred_track || config.track,
        resume_interview_mode: true,
      });
    } catch (err) {
      setResumeError(err?.message || 'Unable to parse resume file.');
    } finally {
      setParsingResume(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const applyDemoProfile = () => {
    setResumeFileName('Neha_Giri_Goswami_Sample.txt');
    setResumeError('');
    onChange({
      ...config,
      ...DEMO_PROFILE,
      resume_interview_mode: true,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-300">
            <Sparkles className="h-3 w-3" />
            End-to-End Mock Interview Loop
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Configure Your Engineering Interview
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tailor the round to your target role, JD keywords, and experience level—evaluate live across 4 engineering axes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasSampleReport && (
            <button
              type="button"
              onClick={onViewSampleReport}
              className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-3.5 py-2 text-xs font-medium text-sky-200 transition hover:bg-sky-500/20"
            >
              View Sample Report
            </button>
          )}
          {recentSessionsCount > 0 && (
            <button
              type="button"
              onClick={onGoAnalytics}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
            >
              Past Rounds ({recentSessionsCount})
            </button>
          )}
          <button
            type="button"
            onClick={applyDemoProfile}
            className="flex items-center gap-1.5 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-2 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/25"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Load Sample Profile
          </button>
        </div>
      </div>

      {focusConcepts?.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-amber-300">Targeted Drill Mode:</span>
            <span>Prioritizing prompts covering weak concepts:</span>
            {focusConcepts.map((c) => (
              <span
                key={c}
                className="rounded-md border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-200"
              >
                {c}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={onClearFocusConcepts}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-amber-300 hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="spatial-glass space-y-5 rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Candidate Name</span>
              <input
                type="text"
                value={config.candidate_name}
                onChange={(e) => updateField('candidate_name', e.target.value)}
                placeholder="e.g., Neha Giri Goswami"
                className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-sky-400/60"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Target Role Title</span>
              <input
                type="text"
                value={config.role_title}
                onChange={(e) => updateField('role_title', e.target.value)}
                placeholder="e.g., Backend Engineer (Python / FastAPI)"
                className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-sky-400/60"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                Interview Track
              </span>
              <span className="text-[11px] text-slate-400">18 curated prompts across 5 domains</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {TRACKS.map((track) => {
                const selected = config.track === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => updateField('track', track.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-sky-400/60 bg-sky-500/15 shadow-[0_0_20px_rgba(56,189,248,0.16)]'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">{track.label}</span>
                      {selected && <span className="h-2 w-2 rounded-full bg-sky-400" />}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                      {track.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-5">
              <span className="text-xs font-medium text-slate-300">Difficulty</span>
              <div className="flex flex-nowrap gap-1">
                {[
                  { id: 'all', label: 'Mixed' },
                  { id: 'entry', label: 'Entry' },
                  { id: 'mid', label: 'Mid' },
                  { id: 'senior', label: 'Senior' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => updateField('difficulty', lvl.id)}
                    className={`rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                      config.difficulty === lvl.id
                        ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                        : 'bg-white/[0.05] text-slate-400 hover:text-white'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <span className="text-xs font-medium text-slate-300">Prompt Count</span>
              <div className="flex gap-1.5">
                {[3, 5, 8].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => updateField('question_count', count)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-medium whitespace-nowrap transition ${
                      config.question_count === count
                        ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                        : 'bg-white/[0.05] text-slate-400 hover:text-white'
                    }`}
                  >
                    {count} Qs
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-3">
              <span className="flex items-center gap-1 text-xs font-medium text-slate-300">
                <Clock className="h-3 w-3 text-sky-400" />
                Timer
              </span>
              <div className="flex gap-1">
                {[
                  { val: 0, label: 'Off' },
                  { val: 15, label: '15m' },
                  { val: 30, label: '30m' },
                ].map((t) => (
                  <button
                    key={t.val}
                    type="button"
                    onClick={() => updateField('timer_minutes', t.val)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-medium whitespace-nowrap transition ${
                      config.timer_minutes === t.val
                        ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                        : 'bg-white/[0.05] text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Languages className="h-3.5 w-3.5 text-sky-400" />
                Interview Language ({SUPPORTED_LANGUAGES.length} Global Languages)
              </span>
              <span className="text-[10px] text-slate-400">
                Polite, professional tone with honest constructive evaluation
              </span>
            </div>
            <div
              role="group"
              aria-label="Select interview language"
              className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onLanguageChange(lang.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                    language === lang.id
                      ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                      : 'bg-white/[0.05] text-slate-400 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <div className="truncate">{lang.nativeName}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="spatial-glass flex flex-col justify-between space-y-5 rounded-2xl p-5 sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">Resume Upload &amp; Role Context</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Upload your resume so Alex interviews you directly on your own projects &amp; stack.
                </p>
              </div>
              {config.resume_text?.trim().length >= 25 && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(config.resume_interview_mode)}
                  onClick={() => updateField('resume_interview_mode', !config.resume_interview_mode)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                    config.resume_interview_mode
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'bg-white/[0.06] text-slate-400 hover:text-white'
                  }`}
                >
                  {config.resume_interview_mode ? 'Resume Qs ON' : 'Resume Qs OFF'}
                </button>
              )}
            </div>

            <div className="rounded-xl border border-dashed border-sky-400/35 bg-sky-500/[0.05] p-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md"
                aria-label="Upload resume file"
                onChange={handleResumeUpload}
                className="hidden"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={parsingResume}
                  className="flex items-center gap-2 rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-200 ring-1 ring-sky-400/40 transition hover:bg-sky-500/30"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  <span>
                    {parsingResume
                      ? 'Reading Resume...'
                      : resumeFileName
                        ? 'Replace Resume (.pdf / .txt)'
                        : 'Upload Resume (.pdf / .txt)'}
                  </span>
                </button>
                <span className="text-[10px] text-emerald-300">
                  100% parsed locally · 0 bytes uploaded
                </span>
              </div>

              {resumeFileName && (
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-200">
                  <span className="flex items-center gap-1.5 truncate">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span className="truncate font-medium">{resumeFileName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setResumeFileName('');
                      onChange({ ...config, resume_text: '', resume_interview_mode: false });
                    }}
                    className="text-slate-400 hover:text-rose-300"
                  >
                    Clear
                  </button>
                </div>
              )}

              {resumeError && <p className="mt-1.5 text-[11px] text-amber-300">{resumeError}</p>}

              {parsedResume.skills.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1 border-t border-white/10 pt-2">
                  {parsedResume.skills.slice(0, 7).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-sky-400/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-200"
                    >
                      {skill}
                    </span>
                  ))}
                  {parsedResume.projects.length > 0 && (
                    <span className="rounded-md border border-emerald-400/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-200">
                      {parsedResume.projects.length} projects detected
                    </span>
                  )}
                </div>
              )}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Resume Highlights / Experience Text</span>
              <textarea
                rows={3}
                value={config.resume_text}
                onChange={(e) => {
                  const val = e.target.value;
                  onChange({
                    ...config,
                    resume_text: val,
                    resume_interview_mode: val.trim().length >= 25 ? true : config.resume_interview_mode,
                  });
                }}
                placeholder="Upload a PDF/TXT above or paste projects & internships so Alex asks real questions about your work..."
                className="w-full resize-none rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-100 placeholder-slate-500 outline-none transition focus:border-sky-400/60"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Target Job Description (Optional)</span>
              <textarea
                rows={2}
                value={config.job_description}
                onChange={(e) => updateField('job_description', e.target.value)}
                placeholder="Paste target JD stack (e.g., FastAPI, PostgreSQL, Redis, React)..."
                className="w-full resize-none rounded-xl border border-white/10 bg-slate-950/60 p-2.5 text-xs leading-relaxed text-slate-100 placeholder-slate-500 outline-none transition focus:border-sky-400/60"
              />
            </label>

            <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-sky-400" />
                  <div>
                    <div className="text-xs font-medium text-slate-200">
                      AI Proctored Camera &amp; Posture Coach
                    </div>
                    <p className="text-[10px] text-slate-400">
                      100% on-device framing, posture &amp; tab-focus check (never uploaded)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(config.proctored_mode)}
                  onClick={() => updateField('proctored_mode', !config.proctored_mode)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    config.proctored_mode
                      ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                      : 'bg-white/[0.06] text-slate-400 hover:text-white'
                  }`}
                >
                  {config.proctored_mode ? 'Enabled' : 'Enable'}
                </button>
              </div>
              {config.proctored_mode && (
                <label className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-300">
                  <span>Request webcam permission automatically on start</span>
                  <input
                    type="checkbox"
                    checked={Boolean(config.auto_start_camera)}
                    onChange={(e) => updateField('auto_start_camera', e.target.checked)}
                    className="h-3.5 w-3.5 accent-sky-500"
                  />
                </label>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <button
                type="button"
                onClick={() => setPrivacyOpen((v) => !v)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-slate-200">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>
                    {customGeminiKey.trim()
                      ? 'Gemini 2.5 Flash Cloud Key Active'
                      : 'Free Offline Rubric Engine (Zero Cost)'}
                  </span>
                </span>
                <span className="text-[11px] text-sky-400">
                  {privacyOpen ? 'Hide' : 'API Settings'}
                </span>
              </button>

              {privacyOpen && (
                <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <KeyRound className="h-3.5 w-3.5 text-sky-400" />
                    <span>Optional Gemini API Key (header-only, never stored)</span>
                  </label>
                  <input
                    type="password"
                    value={customGeminiKey}
                    onChange={(e) => onKeyChange(e.target.value)}
                    placeholder="AIza... (leave empty for free deterministic rubric)"
                    className="w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400/60"
                  />
                  <p className="text-[10px] leading-relaxed text-slate-400">
                    Sent strictly in the <code className="text-sky-300">x-goog-api-key</code> request header—never in URL query strings.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-sky-400" />
                4-Axis Rubric + Report Card Export
              </span>
              <span>~{config.question_count * 3} min round</span>
            </div>

            <button
              type="button"
              onClick={onStart}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:brightness-110 disabled:opacity-60"
            >
              <span>{loading ? 'Preparing Interview Room...' : 'Start Interview Session'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
