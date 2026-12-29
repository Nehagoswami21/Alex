import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileJson,
  PlusCircle,
  Printer,
  Target,
} from 'lucide-react';
import {
  ConceptMasteryDonut,
  QuestionBreakdownChart,
  RadarChart4Axis,
} from './Charts';

const VERDICT_STYLE = {
  'Strong Hire': 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  Hire: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  'Lean Hire': 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  'Needs Practice': 'border-rose-400/40 bg-rose-500/15 text-rose-200',
};

export default function ReportCardView({
  report,
  onPracticeWeakTopics,
  onNewSession,
  onGoAnalytics,
  onExportMd,
  onExportJson,
}) {
  const [openTranscript, setOpenTranscript] = useState(0);

  if (!report) return null;

  const verdictBadge = VERDICT_STYLE[report.verdict] || VERDICT_STYLE['Lean Hire'];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <section className="spatial-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-slate-300">
              <Award className="h-3.5 w-3.5 text-sky-400" />
              Final Engineering Report Card
            </span>
            {report.session?.is_demo && (
              <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium text-indigo-200">
                Sample Showcase Data
              </span>
            )}
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${verdictBadge}`}>
              Verdict: {report.verdict}
            </span>
          </div>
          <h1 className="text-2xl font-semibold text-white">
            {report.session.candidate_name} · {report.session.role_title}
          </h1>
          <p className="text-xs text-slate-400">{report.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-5 py-3 text-center">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Composite</div>
            <div className="text-3xl font-bold text-white">{report.average_score}%</div>
          </div>

          <div className="no-print flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportMd}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 text-sky-400" />
                <span>Export .md</span>
              </button>
              <button
                type="button"
                onClick={onExportJson}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
              >
                <FileJson className="h-3.5 w-3.5 text-indigo-400" />
                <span>Export .json</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
              >
                <Printer className="h-3.5 w-3.5 text-emerald-400" />
                <span>Print / PDF</span>
              </button>
            </div>
            <div className="flex gap-2">
              {report.weak_topics?.length > 0 && (
                <button
                  type="button"
                  onClick={() => onPracticeWeakTopics(report.weak_topics.map((w) => w.concept))}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>Practice Weak Topics</span>
                </button>
              )}
              <button
                type="button"
                onClick={onNewSession}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>New Round</span>
              </button>
              <button
                type="button"
                onClick={onGoAnalytics}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>History</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="spatial-glass flex flex-col items-center justify-center rounded-2xl p-6 lg:col-span-4">
          <h2 className="mb-2 text-sm font-semibold text-white">4-Axis Competency Radar</h2>
          <RadarChart4Axis axes={report.axes} />
        </section>

        <section className="spatial-glass flex flex-col justify-between rounded-2xl p-6 lg:col-span-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Per-Question Performance</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Score &amp; grade across each evaluated round prompt.
            </p>
          </div>
          <div className="mt-3">
            <QuestionBreakdownChart answers={report.answers} />
          </div>
        </section>

        <section className="spatial-glass flex flex-col justify-between space-y-4 rounded-2xl p-6 lg:col-span-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Concept Mastery &amp; Gaps</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Domain keyword coverage ratio across responses.
            </p>
          </div>
          <ConceptMasteryDonut answers={report.answers} />
          <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            {[
              { label: 'Accuracy', val: report.axes?.accuracy_score || 0 },
              { label: 'Depth', val: report.axes?.depth_score || 0 },
              { label: 'Clarity', val: report.axes?.clarity_score || 0 },
              { label: 'Edge Cases', val: report.axes?.edge_cases_score || 0 },
            ].map((axis) => (
              <div
                key={axis.label}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs"
              >
                <span className="text-slate-400">{axis.label}</span>
                <span className="font-mono font-semibold text-white">{axis.val}%</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="spatial-glass space-y-3 rounded-2xl p-6">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <BookOpen className="h-4 w-4 text-amber-400" />
            <span>Targeted Study Plan (Missed Concepts)</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Review these architectural concepts to raise your next composite evaluation score.
          </p>
        </div>

        {report.weak_topics?.length ? (
          <div className="flex flex-wrap gap-2">
            {report.weak_topics.map((item) => (
              <div
                key={item.concept}
                className="flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-100"
              >
                <span className="font-mono font-medium">{item.concept}</span>
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                  {item.mentions}x
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            Zero critical concept gaps detected across evaluated responses.
          </div>
        )}
      </section>

      {report.proctoring && (
        <section className="spatial-glass space-y-4 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Camera className="h-4 w-4 text-sky-400" />
                <span>Live Presence, Posture &amp; Interview Etiquette Coach</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                On-device framing, sitting posture, lighting &amp; window-focus coaching from your session.
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] text-slate-300">
              {report.proctoring.camera_enabled
                ? `${report.proctoring.sample_count} on-device posture frames analyzed`
                : 'Checklist & Window-Focus Telemetry'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              {
                label: 'Posture Alignment',
                val:
                  report.proctoring.posture_score !== null &&
                  report.proctoring.posture_score !== undefined
                    ? `${report.proctoring.posture_score}%`
                    : 'Not Captured',
              },
              {
                label: 'Camera Framing',
                val:
                  report.proctoring.framing_score !== null &&
                  report.proctoring.framing_score !== undefined
                    ? `${report.proctoring.framing_score}%`
                    : 'Not Captured',
              },
              {
                label: 'Lighting Quality',
                val:
                  report.proctoring.lighting_score !== null &&
                  report.proctoring.lighting_score !== undefined
                    ? `${report.proctoring.lighting_score}%`
                    : 'Not Captured',
              },
              {
                label: 'Window Focus',
                val: `${report.proctoring.focus_score ?? 100}% (${report.proctoring.tab_switches ?? 0} leaves)`,
              },
              {
                label: 'Speaking Pace',
                val: report.proctoring.speaking_wpm
                  ? `${report.proctoring.speaking_wpm} WPM (${report.proctoring.filler_count || 0} fillers)`
                  : 'Typed / Ready',
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
              >
                <div className="text-[11px] text-slate-400">{m.label}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-white">{m.val}</div>
              </div>
            ))}
          </div>

          {report.proctoring.suggestions?.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {report.proctoring.suggestions.map((tip, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                    tip.severity === 'good'
                      ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-100'
                      : 'border-amber-400/25 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  {tip.severity === 'good' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  )}
                  <div>
                    <div className="font-semibold text-white">{tip.title}</div>
                    <p className="mt-0.5 leading-relaxed text-slate-300">{tip.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="spatial-glass space-y-3 rounded-2xl p-6">
        <h2 className="text-sm font-semibold text-white">
          Full Q&amp;A Transcript ({report.answers.length} evaluated)
        </h2>
        <div className="space-y-2.5">
          {report.answers.map((ans, idx) => {
            const expanded = openTranscript === idx;
            return (
              <div
                key={`${ans.question_id}-${idx}`}
                className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
              >
                <button
                  type="button"
                  onClick={() => setOpenTranscript(expanded ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-sky-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-sky-300">
                      Q{idx + 1} · {ans.overall_score}%
                    </span>
                    <span className="line-clamp-1 text-xs font-medium text-white">
                      {ans.question_prompt}
                    </span>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-white/10 bg-slate-950/40 px-4 py-4 text-xs">
                    <div>
                      <span className="font-semibold text-slate-400">Your Answer:</span>
                      <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-200">
                        {ans.answer_text}
                      </p>
                    </div>
                    {ans.code_notes && (
                      <div>
                        <span className="font-semibold text-slate-400">Code / Architecture Notes:</span>
                        <pre className="mt-1 overflow-x-auto rounded-lg border border-white/10 bg-[#070b13] p-2.5 font-mono text-[11px] text-sky-200">
                          <code>{ans.code_notes}</code>
                        </pre>
                      </div>
                    )}
                    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-slate-300">
                      <span className="font-semibold text-sky-300">Feedback: </span>
                      {ans.feedback}
                    </div>
                    {ans.follow_up_answer && (
                      <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/10 p-2.5 text-slate-200">
                        <span className="font-semibold text-emerald-300">
                          Follow-Up Defense ({ans.follow_up_score}%):{' '}
                        </span>
                        {ans.follow_up_answer} — <span className="italic">{ans.follow_up_feedback}</span>
                      </div>
                    )}
                    <div className="rounded-lg border border-indigo-400/20 bg-indigo-500/10 p-2.5 text-slate-300">
                      <span className="font-semibold text-indigo-300">Reference Answer: </span>
                      {ans.sample_answer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
