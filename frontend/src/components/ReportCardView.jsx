import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  FileJson,
  PlusCircle,
  Target,
} from 'lucide-react';

function RadarChart4Axis({ axes }) {
  const cx = 140;
  const cy = 120;
  const radius = 82;

  const accuracy = (axes?.accuracy_score || 0) / 100;
  const depth = (axes?.depth_score || 0) / 100;
  const clarity = (axes?.clarity_score || 0) / 100;
  const edgeCases = (axes?.edge_cases_score || 0) / 100;

  const points = [
    [cx, cy - radius * accuracy],
    [cx + radius * depth, cy],
    [cx, cy + radius * clarity],
    [cx - radius * edgeCases, cy],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox="0 0 280 245"
      className="mx-auto w-full max-w-[280px]"
      role="img"
      aria-label="4-Axis Engineering Rubric Radar Chart"
    >
      {[0.25, 0.5, 0.75, 1].map((scale) => {
        const r = radius * scale;
        const gridPts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
        return (
          <polygon
            key={scale}
            points={gridPts}
            fill="none"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="1"
          />
        );
      })}
      <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="rgba(148,163,184,0.22)" />
      <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="rgba(148,163,184,0.22)" />

      <polygon
        points={points}
        fill="rgba(56, 189, 248, 0.26)"
        stroke="#38bdf8"
        strokeWidth="2"
      />

      <text x={cx} y="22" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Accuracy ({axes?.accuracy_score || 0}%)
      </text>
      <text x="272" y={cy + 4} textAnchor="end" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Depth ({axes?.depth_score || 0}%)
      </text>
      <text x={cx} y="226" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Clarity ({axes?.clarity_score || 0}%)
      </text>
      <text x="8" y={cy + 4} textAnchor="start" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Edges ({axes?.edge_cases_score || 0}%)
      </text>
    </svg>
  );
}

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

          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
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
        <section className="spatial-glass flex flex-col items-center justify-center rounded-2xl p-6 lg:col-span-5">
          <h2 className="mb-2 text-sm font-semibold text-white">4-Axis Competency Radar</h2>
          <RadarChart4Axis axes={report.axes} />
        </section>

        <section className="spatial-glass space-y-5 rounded-2xl p-6 lg:col-span-7">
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

          <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
            {[
              { label: 'Accuracy', val: report.axes?.accuracy_score || 0 },
              { label: 'Depth', val: report.axes?.depth_score || 0 },
              { label: 'Clarity', val: report.axes?.clarity_score || 0 },
              { label: 'Edge Cases', val: report.axes?.edge_cases_score || 0 },
            ].map((axis) => (
              <div
                key={axis.label}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center"
              >
                <div className="text-[11px] text-slate-400">{axis.label}</div>
                <div className="mt-1 font-mono text-lg font-bold text-white">{axis.val}%</div>
              </div>
            ))}
          </div>
        </section>
      </div>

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
                    <span className="text-xs font-medium text-white line-clamp-1">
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
