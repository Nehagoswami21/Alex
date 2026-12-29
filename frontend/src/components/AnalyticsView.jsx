import React from 'react';
import { Activity, Award, BarChart3, Download, Eye, PlusCircle, Trash2 } from 'lucide-react';
import { TRACKS } from '../data/questions';
import {
  AxisComparisonChart,
  ScoreTrendAreaChart,
  TrackPerformanceChart,
} from './Charts';

export default function AnalyticsView({
  sessions,
  analytics,
  onInspectReport,
  onDeleteSession,
  onClearDemo,
  onLoadDemo,
  onExportCsv,
  onStartNew,
}) {
  const trackLabel = (id) => TRACKS.find((t) => t.id === id)?.short || id;
  const hasDemoSessions = sessions.some((s) => s.is_demo);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Interview Analytics &amp; History</h1>
          <p className="mt-1 text-xs text-slate-400">
            Track longitudinal progress across technical domains, composite scores, and 4-axis rubrics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasDemoSessions ? (
            <button
              type="button"
              onClick={onClearDemo}
              className="rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Clear Demo Data
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadDemo}
              className="rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-2 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/25"
            >
              Load Demo Data
            </button>
          )}
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={onExportCsv}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              <span>Export CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartNew}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Start New Round</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Rounds', value: analytics?.sessions || 0 },
          { label: 'Answers Evaluated', value: analytics?.answers || 0 },
          { label: 'Composite Avg', value: `${analytics?.avg_score || 0}%` },
          { label: 'Edge Cases Avg', value: `${analytics?.avg_edge_cases || 0}%` },
        ].map((card) => (
          <div key={card.label} className="spatial-glass rounded-2xl p-4">
            <div className="text-xs text-slate-400">{card.label}</div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-white">{card.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="spatial-glass space-y-3 rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <Activity className="h-4 w-4 text-sky-400" />
              Composite Score Progression
            </span>
            <span className="text-[11px] text-slate-400">Chronological rounds</span>
          </div>
          <ScoreTrendAreaChart sessions={sessions} />
        </section>

        <section className="spatial-glass space-y-4 rounded-2xl p-5 lg:col-span-4">
          <div>
            <h2 className="text-sm font-semibold text-white">4-Axis Engineering Averages</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Aggregate strength across all evaluated responses.
            </p>
          </div>
          <AxisComparisonChart analytics={analytics} />
        </section>

        <section className="spatial-glass space-y-4 rounded-2xl p-5 lg:col-span-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Track Benchmarks</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Average score by domain track.
            </p>
          </div>
          <TrackPerformanceChart sessions={sessions} />
        </section>
      </div>

      <section className="spatial-glass overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <span className="flex items-center gap-2 text-sm font-semibold text-white">
            <BarChart3 className="h-4 w-4 text-sky-400" />
            Session History
          </span>
          <span className="text-xs text-slate-400">{sessions.length} saved rounds</span>
        </div>

        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center space-y-3 py-14 text-center">
            <Award className="h-8 w-8 text-slate-500" />
            <p className="text-sm text-slate-300">No interview sessions recorded yet.</p>
            <button
              type="button"
              onClick={onStartNew}
              className="rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2 text-xs font-medium text-sky-200 hover:bg-sky-500/25"
            >
              Launch First Mock Interview
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Candidate / Role</th>
                  <th className="px-4 py-3">Track</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Avg Score</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {sessions.map((s) => (
                  <tr key={s.id} className="transition hover:bg-white/[0.03]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 font-medium text-white">
                        <span>{s.candidate_name || 'Candidate'}</span>
                        {s.is_demo && (
                          <span className="rounded border border-indigo-400/30 bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-200">
                            Demo
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">{s.role_title || 'Software Engineer'}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] text-slate-200">
                        {trackLabel(s.track)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-300">
                      {s.answer_count}/{s.question_count} Qs
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-sky-300">
                      {s.avg_score || 0}%
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                          s.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                            : 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30'
                        }`}
                      >
                        {s.status === 'completed' ? 'Completed' : 'In Progress'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectReport(s.id)}
                          className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                        >
                          <Eye className="h-3 w-3 text-sky-400" />
                          <span>Report</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          title="Delete session"
                          className="rounded-lg border border-white/10 bg-white/[0.05] p-1.5 text-slate-400 hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
