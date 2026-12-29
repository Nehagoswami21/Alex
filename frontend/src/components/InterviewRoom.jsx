import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  FileText,
  HelpCircle,
  Lightbulb,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import CameraProctorPanel from './CameraProctorPanel';
import { getLanguageMeta } from '../data/languages';
import { analyzeSpeakingDelivery } from '../utils/postureAnalyzer';

function ScoreBar({ label, value }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono font-semibold text-white">{value}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, value || 0))}%` }}
        />
      </div>
    </div>
  );
}

function formatSeconds(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function InterviewRoom({
  session,
  currentIndex,
  onSelectIndex,
  answersByQuestion,
  language,
  answerText,
  onAnswerChange,
  codeNotes,
  onCodeNotesChange,
  onSubmitAnswer,
  evaluating,
  evalError,
  onClearError,
  onNext,
  onFinish,
  completing,
  secondsLeft,
  telemetry,
  onProctorSample,
  onSpeechSample,
  onTabSwitch,
  onCameraStateChange,
  onSubmitFollowUp,
}) {
  const [composerTab, setComposerTab] = useState('answer');
  const [showHint, setShowHint] = useState(false);
  const [showSample, setShowSample] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [handsFreeVoice, setHandsFreeVoice] = useState(true);
  const [paceRecording, setPaceRecording] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [followUpDraft, setFollowUpDraft] = useState('');
  const recognitionRef = useRef(null);
  const micStartRef = useRef(0);
  const paceStartRef = useRef(0);
  const answerRef = useRef(answerText);
  const silenceEvalTimerRef = useRef(null);
  const idleStopTimerRef = useRef(null);
  const handsFreeRef = useRef(handsFreeVoice);

  useEffect(() => {
    answerRef.current = answerText;
  }, [answerText]);

  useEffect(() => {
    handsFreeRef.current = handsFreeVoice;
  }, [handsFreeVoice]);

  const stopMic = useCallback(() => {
    clearTimeout(silenceEvalTimerRef.current);
    clearTimeout(idleStopTimerRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped recognizer
      }
      recognitionRef.current = null;
    }
    setInterimText('');
    setListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopMic();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopMic]);

  const langMeta = getLanguageMeta(language);

  const speakText = useCallback(
    (textToSpeak) => {
      if (!('speechSynthesis' in window) || !textToSpeak) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = langMeta.locale;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [langMeta.locale]
  );

  const questions = session?.questions || [];
  const question = questions[currentIndex];
  const evaluation = question ? answersByQuestion[question.id] : null;
  const answeredCount = Object.keys(answersByQuestion).length;
  const isLast = currentIndex >= questions.length - 1;

  if (!session || !question) return null;

  const promptText =
    language === 'ja' && question.prompt_ja
      ? question.prompt_ja
      : language === 'en'
        ? question.prompt
        : `${langMeta.promptPrefix}${question.prompt}`;
  const wordCount = (answerText || '').trim() ? (answerText || '').trim().split(/\s+/).length : 0;

  const toggleSpeak = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    speakText(promptText);
  };

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    if (listening && recognitionRef.current) {
      stopMic();
      return;
    }
    const rec = new SpeechRec();
    rec.lang = langMeta.locale;
    rec.continuous = true;
    rec.interimResults = true;
    micStartRef.current = Date.now();

    const resetIdleCutoff = () => {
      clearTimeout(idleStopTimerRef.current);
      // Low-data guard: auto-close mic stream after 45s of silence
      idleStopTimerRef.current = setTimeout(() => {
        stopMic();
      }, 45000);
    };
    resetIdleCutoff();

    rec.onresult = (event) => {
      resetIdleCutoff();
      let newFinals = '';
      let liveInterim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          newFinals += ` ${piece}`;
        } else {
          liveInterim += ` ${piece}`;
        }
      }

      setInterimText(liveInterim.trim());

      const cleanedFinal = newFinals.trim();
      if (cleanedFinal) {
        const updatedText = answerRef.current
          ? `${answerRef.current.trim()} ${cleanedFinal}`
          : cleanedFinal;
        answerRef.current = updatedText;
        onAnswerChange(updatedText);

        const delivery = analyzeSpeakingDelivery(cleanedFinal, Date.now() - micStartRef.current);
        micStartRef.current = Date.now();
        if (delivery && onSpeechSample) {
          onSpeechSample(delivery);
        }

        const totalWords = updatedText.trim().split(/\s+/).filter(Boolean).length;
        if (handsFreeRef.current && totalWords >= 6) {
          clearTimeout(silenceEvalTimerRef.current);
          silenceEvalTimerRef.current = setTimeout(async () => {
            stopMic();
            const res = await onSubmitAnswer(answerRef.current);
            if (res && handsFreeRef.current) {
              const spokenReply = `${langMeta.spokenPrefix(res.overall_score, res.grade)} ${res.feedback} ${langMeta.followUpPrefix} ${res.follow_up}`;
              speakText(spokenReply);
            }
          }, 2400);
        }
      }
    };
    rec.onerror = () => stopMic();
    rec.onend = () => {
      setInterimText('');
      setListening(false);
    };
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleShortcutKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && answerText.trim() && !evaluating) {
      e.preventDefault();
      onSubmitAnswer();
    }
  };

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const handleStepSwitch = (idx) => {
    stopMic();
    setShowHint(false);
    setShowSample(false);
    setFollowUpDraft('');
    onSelectIndex(idx);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="spatial-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {questions.map((q, idx) => {
            const done = Boolean(answersByQuestion[q.id]);
            const active = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleStepSwitch(idx)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-sky-500/25 text-white ring-1 ring-sky-400/50'
                    : done
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                      : 'bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {done && <CheckCircle2 className="h-3 w-3" />}
                <span>Q{idx + 1}</span>
              </button>
            );
          })}
          <span className="ml-2 text-xs text-slate-400">
            {answeredCount}/{questions.length} evaluated
          </span>
        </div>

        <div className="flex items-center gap-3">
          {typeof secondsLeft === 'number' && (
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs ${
                secondsLeft < 120
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                  : 'border-white/10 bg-white/[0.04] text-slate-300'
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              <span>{formatSeconds(secondsLeft)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onFinish}
            disabled={completing || answeredCount === 0}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-emerald-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Award className="h-3.5 w-3.5" />
            <span>{completing ? 'Generating...' : 'Finish & View Report'}</span>
          </button>
        </div>
      </div>

      <CameraProctorPanel
        proctoredMode={Boolean(session?.proctored_mode)}
        autoStartCamera={Boolean(session?.auto_start_camera)}
        speaking={speaking}
        telemetry={telemetry}
        onSample={onProctorSample}
        onTabSwitch={onTabSwitch}
        onCameraStateChange={onCameraStateChange}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <section className="spatial-glass space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="alex-orb flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-xs font-bold text-white">
                  AI
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                      Prompt {currentIndex + 1} of {questions.length}
                    </span>
                    <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium uppercase text-slate-300">
                      {question.difficulty}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {session.role_title} · {session.candidate_name}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSpeak}
                  className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
                >
                  {speaking ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-sky-400" />}
                  <span>{speaking ? 'Stop Audio' : 'Listen'}</span>
                </button>
                {question.hint && (
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      showHint
                        ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                        : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>Hint</span>
                  </button>
                )}
              </div>
            </div>

            <h2 className="text-base font-medium leading-relaxed text-white sm:text-lg">
              {promptText}
            </h2>

            {showHint && question.hint && (
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
                <span className="font-semibold text-amber-300">Interviewer Hint: </span>
                {question.hint}
              </div>
            )}

            {question.code_snippet && (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#070b13] p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-500">
                  <span>Prompt Context / Code Snippet</span>
                </div>
                <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-sky-200">
                  <code>{question.code_snippet}</code>
                </pre>
              </div>
            )}
          </section>

          <section className="spatial-glass space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1">
                <button
                  type="button"
                  onClick={() => setComposerTab('answer')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    composerTab === 'answer'
                      ? 'bg-sky-500/25 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Response ({wordCount}w)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setComposerTab('code')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    composerTab === 'code'
                      ? 'bg-sky-500/25 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>
                    Code / Design Notes{codeNotes?.trim() ? ' •' : ''}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={handsFreeVoice}
                  onClick={() => setHandsFreeVoice((v) => !v)}
                  title="Auto-evaluate on 2.4s pause & speak feedback aloud"
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                    handsFreeVoice
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'
                  }`}
                >
                  Hands-Free {handsFreeVoice ? 'ON' : 'OFF'}
                </button>

                {speechSupported ? (
                  <button
                    type="button"
                    onClick={toggleMic}
                    title="Low-data live speech dictation (~3 KB/min, auto-closes on silence)"
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      listening
                        ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                        : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-sky-400" />}
                    <span>{listening ? 'Stop Mic' : 'Speak'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!paceRecording) {
                        paceStartRef.current = Date.now();
                        setPaceRecording(true);
                      } else {
                        setPaceRecording(false);
                        const delivery = analyzeSpeakingDelivery(
                          answerText,
                          Date.now() - paceStartRef.current
                        );
                        if (delivery && onSpeechSample) onSpeechSample(delivery);
                      }
                    }}
                    title="Speak your typed response aloud to measure WPM & filler cadence in any browser"
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      paceRecording
                        ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                        : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5 text-sky-400" />
                    <span>{paceRecording ? 'Stop Pace Check' : 'Time Spoken Pace'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onAnswerChange(question.sample_answer)}
                  className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  Insert Sample
                </button>
              </div>
            </div>

            {listening && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-100">
                <span className="truncate">
                  <strong className="text-sky-300">Hearing live:</strong>{' '}
                  {interimText || 'Speak naturally — pauses >2.4s trigger instant reply'}
                </span>
                <span className="shrink-0 text-[10px] text-slate-400">Low-Data Text</span>
              </div>
            )}

            {composerTab === 'answer' ? (
              <textarea
                rows={7}
                value={answerText}
                onChange={(e) => onAnswerChange(e.target.value)}
                onKeyDown={handleShortcutKeyDown}
                placeholder="Explain your architecture, trade-offs, complexity, HTTP status codes, and failure handling... (Ctrl+Enter to evaluate)"
                className="w-full resize-y rounded-xl border border-white/10 bg-slate-950/60 p-3.5 text-sm leading-relaxed text-slate-100 placeholder-slate-500 outline-none transition focus:border-sky-400/60"
              />
            ) : (
              <textarea
                rows={7}
                value={codeNotes}
                onChange={(e) => onCodeNotesChange(e.target.value)}
                onKeyDown={handleShortcutKeyDown}
                placeholder="Write pseudocode, SQL indexes, API payloads, or Big-O notes—counted directly toward rubric depth & clarity..."
                className="w-full resize-y rounded-xl border border-white/10 bg-[#070b13] p-3.5 font-mono text-xs leading-relaxed text-sky-100 placeholder-slate-500 outline-none transition focus:border-sky-400/60"
              />
            )}

            {evalError && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{evalError}</span>
                </div>
                <button
                  type="button"
                  onClick={onClearError}
                  className="text-rose-300 underline hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onAnswerChange('');
                  onCodeNotesChange('');
                }}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear Draft</span>
              </button>

              <button
                type="button"
                onClick={() => onSubmitAnswer()}
                disabled={evaluating || !answerText.trim()}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {evaluating
                    ? 'Evaluating Rubric...'
                    : evaluation
                      ? 'Re-Evaluate Answer'
                      : 'Evaluate Answer'}
                </span>
              </button>
            </div>
          </section>
        </div>

        <aside className="spatial-glass flex flex-col justify-between rounded-2xl p-5 sm:p-6 lg:col-span-5">
          {!evaluation ? (
            <div className="flex h-full min-h-[340px] flex-col items-center justify-center space-y-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                <HelpCircle className="h-6 w-6 text-sky-400" />
              </div>
              <div className="max-w-xs space-y-1.5">
                <h3 className="text-sm font-semibold text-white">Live 4-Axis Rubric Waiting</h3>
                <p className="text-xs leading-relaxed text-slate-400">
                  Submit your response to inspect Concept Accuracy, Depth &amp; Trade-offs, Clarity, Edge Cases, missing keywords, and the interviewer follow-up probe.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 pt-2">
                {question.concepts.slice(0, 6).map((c) => (
                  <span
                    key={c}
                    className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-400"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-medium text-sky-300">{evaluation.source}</span>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="text-3xl font-bold text-white">{evaluation.overall_score}%</span>
                    <span className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-200">
                      Grade {evaluation.grade}
                    </span>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                  Evaluated
                </span>
              </div>

              <div className="space-y-3">
                <ScoreBar label="Concept Accuracy" value={evaluation.accuracy_score} />
                <ScoreBar label="Depth & Trade-offs" value={evaluation.depth_score} />
                <ScoreBar label="Structure & Clarity" value={evaluation.clarity_score} />
                <ScoreBar label="Edge Cases & Ops" value={evaluation.edge_cases_score} />
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-xs leading-relaxed text-slate-200">
                {evaluation.feedback}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {evaluation.matched_concepts.map((c) => (
                    <span
                      key={c}
                      className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-200"
                    >
                      ✓ {c}
                    </span>
                  ))}
                  {evaluation.missed_concepts.map((c) => (
                    <span
                      key={c}
                      className="rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-200"
                    >
                      + {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-indigo-400/25 bg-indigo-500/10 p-3.5 text-xs">
                <p className="font-semibold text-indigo-300">Interviewer Follow-Up Probe</p>
                <p className="leading-relaxed text-slate-200">{evaluation.follow_up}</p>

                {evaluation.follow_up_answer ? (
                  <div className="space-y-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-300">
                        Follow-Up Defense Scored: {evaluation.follow_up_score}%
                      </span>
                    </div>
                    <p className="text-slate-200">{evaluation.follow_up_feedback}</p>
                  </div>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={followUpDraft}
                      onChange={(e) => setFollowUpDraft(e.target.value)}
                      placeholder="Answer the interviewer's follow-up probe..."
                      className="flex-1 rounded-lg border border-white/15 bg-slate-950/60 px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400/60"
                    />
                    <button
                      type="button"
                      disabled={!followUpDraft.trim()}
                      onClick={() => {
                        onSubmitFollowUp(followUpDraft);
                        setFollowUpDraft('');
                      }}
                      className="rounded-lg bg-indigo-500/80 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
                    >
                      Submit Follow-Up
                    </button>
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowSample((v) => !v)}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  {showSample ? 'Hide Senior Reference Answer' : 'View Senior Reference Answer'}
                </button>
                {showSample && (
                  <p className="mt-2 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-300">
                    {evaluation.sample_answer}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
                {!isLast ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowHint(false);
                      setShowSample(false);
                      setFollowUpDraft('');
                      onNext();
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onFinish}
                    disabled={completing}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>{completing ? 'Generating...' : 'Generate Report Card'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
