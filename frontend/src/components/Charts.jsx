import React from 'react';
import { TRACKS } from '../data/questions';

export function RadarChart4Axis({ axes }) {
  const cx = 145;
  const cy = 122;
  const radius = 80;

  const accuracy = (axes?.accuracy_score || 0) / 100;
  const depth = (axes?.depth_score || 0) / 100;
  const clarity = (axes?.clarity_score || 0) / 100;
  const edgeCases = (axes?.edge_cases_score || 0) / 100;

  const points = [
    [cx, cy - radius * accuracy],
    [cx + radius * depth, cy],
    [cx, cy + radius * clarity],
    [cx - radius * edgeCases, cy],
  ];
  const polyPoints = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox="0 0 290 248"
      className="mx-auto w-full max-w-[290px]"
      role="img"
      aria-label="4-Axis Engineering Rubric Radar Chart"
    >
      <defs>
        <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((scale) => {
        const r = radius * scale;
        const gridPts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
        return (
          <polygon
            key={scale}
            points={gridPts}
            fill="none"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth="1"
          />
        );
      })}
      <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="rgba(148,163,184,0.2)" />
      <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="rgba(148,163,184,0.2)" />

      <polygon points={polyPoints} fill="url(#radarFill)" stroke="#38bdf8" strokeWidth="2" />
      {points.map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="3.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
      ))}

      <text x={cx} y="22" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Accuracy ({axes?.accuracy_score || 0}%)
      </text>
      <text x="284" y={cy + 4} textAnchor="end" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Depth ({axes?.depth_score || 0}%)
      </text>
      <text x={cx} y="228" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Clarity ({axes?.clarity_score || 0}%)
      </text>
      <text x="6" y={cy + 4} textAnchor="start" fill="#e2e8f0" fontSize="11" fontWeight="600">
        Edges ({axes?.edge_cases_score || 0}%)
      </text>
    </svg>
  );
}

export function QuestionBreakdownChart({ answers = [] }) {
  if (!answers.length) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-slate-400">
        Submit at least one prompt to view per-question score distribution.
      </div>
    );
  }

  const width = 360;
  const height = 210;
  const padX = 36;
  const padTop = 22;
  const padBottom = 34;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;
  const step = chartW / Math.max(answers.length, 1);
  const barW = Math.min(44, Math.max(18, step * 0.56));

  const yFor = (val) => padTop + chartH - (Math.min(100, Math.max(0, val)) / 100) * chartH;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      role="img"
      aria-label="Per-Question Score Breakdown Chart"
    >
      <defs>
        <linearGradient id="barHigh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="barMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id="barLow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {[25, 50, 75, 100].map((tick) => {
        const y = yFor(tick);
        return (
          <g key={tick}>
            <line
              x1={padX}
              y1={y}
              x2={width - padX / 2}
              y2={y}
              stroke="rgba(148, 163, 184, 0.14)"
              strokeDasharray={tick === 75 ? '3 3' : undefined}
            />
            <text x={padX - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize="9">
              {tick}%
            </text>
          </g>
        );
      })}

      <line
        x1={padX}
        y1={yFor(0)}
        x2={width - padX / 2}
        y2={yFor(0)}
        stroke="rgba(148, 163, 184, 0.25)"
      />

      {answers.map((ans, idx) => {
        const score = ans.overall_score || 0;
        const barH = (score / 100) * chartH;
        const cx = padX + step * idx + step / 2;
        const x = cx - barW / 2;
        const y = yFor(score);
        const fill = score >= 80 ? 'url(#barHigh)' : score >= 62 ? 'url(#barMid)' : 'url(#barLow)';
        return (
          <g key={`${ans.question_id}-${idx}`}>
            <rect x={x} y={y} width={barW} height={Math.max(4, barH)} rx="6" fill={fill} />
            <text x={cx} y={Math.max(12, y - 6)} textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="600">
              {score}%
            </text>
            <text x={cx} y={height - 14} textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="500">
              Q{idx + 1}
            </text>
            <text x={cx} y={height - 3} textAnchor="middle" fill="#64748b" fontSize="8.5">
              {ans.grade}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ConceptMasteryDonut({ answers = [] }) {
  const matchedTotal = answers.reduce((sum, a) => sum + (a.matched_concepts?.length || 0), 0);
  const missedTotal = answers.reduce((sum, a) => sum + (a.missed_concepts?.length || 0), 0);
  const total = matchedTotal + missedTotal;
  const pct = total ? Math.round((matchedTotal / total) * 100) : 0;

  const r = 46;
  const circumference = 2 * Math.PI * r;
  const dash = (pct / 100) * circumference;

  return (
    <div className="flex items-center gap-5">
      <svg
        viewBox="0 0 124 124"
        className="h-28 w-28 shrink-0"
        role="img"
        aria-label="Concept Mastery Donut Chart"
      >
        <defs>
          <linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
        <circle
          cx="62"
          cy="62"
          r={r}
          fill="none"
          stroke="rgba(251, 191, 36, 0.22)"
          strokeWidth="12"
        />
        <circle
          cx="62"
          cy="62"
          r={r}
          fill="none"
          stroke="url(#donutGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform="rotate(-90 62 62)"
        />
        <text x="62" y="59" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="700">
          {pct}%
        </text>
        <text x="62" y="75" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Mastered
        </text>
      </svg>

      <div className="space-y-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="text-slate-300">Covered Concepts:</span>
          <span className="font-mono font-semibold text-white">{matchedTotal}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="text-slate-300">Gaps to Review:</span>
          <span className="font-mono font-semibold text-white">{missedTotal}</span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Measures domain keyword &amp; trade-off coverage across evaluated answers.
        </p>
      </div>
    </div>
  );
}

export function ScoreTrendAreaChart({ sessions = [] }) {
  const ordered = [...sessions]
    .filter((s) => (s.answer_count || 0) > 0)
    .slice(0, 12)
    .reverse();

  if (!ordered.length) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-slate-400">
        Complete or evaluate at least one interview round to plot your score trend.
      </div>
    );
  }

  const width = 440;
  const height = 200;
  const padX = 36;
  const plotInsetX = 22;
  const padTop = 22;
  const padBottom = 32;
  const chartW = width - padX - 18;
  const chartH = height - padTop - padBottom;

  const xFor = (idx) =>
    ordered.length === 1
      ? padX + chartW / 2
      : padX + plotInsetX + (idx / (ordered.length - 1)) * (chartW - plotInsetX * 2);
  const yFor = (val) => padTop + chartH - (Math.min(100, Math.max(0, val)) / 100) * chartH;

  const pts = ordered.map((s, idx) => [xFor(idx), yFor(s.avg_score || 0), s]);
  const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1][0].toFixed(1)} ${yFor(0).toFixed(1)} L ${pts[0][0].toFixed(1)} ${yFor(0).toFixed(1)} Z`
      : '';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      role="img"
      aria-label="Score Progression Trend Chart"
    >
      <defs>
        <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[25, 50, 75, 100].map((tick) => {
        const y = yFor(tick);
        return (
          <g key={tick}>
            <line x1={padX} y1={y} x2={width - padX / 2} y2={y} stroke="rgba(148,163,184,0.14)" />
            <text x={padX - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize="9">
              {tick}%
            </text>
          </g>
        );
      })}

      {areaPath && <path d={areaPath} fill="url(#trendArea)" />}
      {pts.length > 1 && (
        <path d={linePath} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
      )}

      {pts.map(([x, y, s], idx) => (
        <g key={s.id || idx}>
          <circle cx={x} cy={y} r="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <text x={x} y={Math.max(12, y - 9)} textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="600">
            {s.avg_score || 0}%
          </text>
          <text x={x} y={height - 10} textAnchor="middle" fill="#94a3b8" fontSize="9.5">
            R{idx + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function AxisComparisonChart({ analytics }) {
  const rows = [
    { label: 'Concept Accuracy', val: Math.round(analytics?.avg_accuracy || 0), color: 'from-sky-400 to-blue-500' },
    { label: 'Depth & Trade-offs', val: Math.round(analytics?.avg_depth || 0), color: 'from-indigo-400 to-violet-500' },
    { label: 'Structure & Clarity', val: Math.round(analytics?.avg_clarity || 0), color: 'from-emerald-400 to-teal-500' },
    { label: 'Edge Cases & Ops', val: Math.round(analytics?.avg_edge_cases || 0), color: 'from-amber-400 to-orange-500' },
  ];

  return (
    <div className="space-y-3.5" role="region" aria-label="Engineering Axis Benchmark Chart">
      {rows.map((row) => (
        <div key={row.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">{row.label}</span>
            <span className="font-mono font-semibold text-white">{row.val}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${row.color} transition-all duration-500`}
              style={{ width: `${Math.min(100, Math.max(0, row.val))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrackPerformanceChart({ sessions = [] }) {
  const trackMap = new Map();
  for (const s of sessions) {
    if (!s.answer_count) continue;
    const key = s.track || 'backend';
    const curr = trackMap.get(key) || { sum: 0, count: 0 };
    curr.sum += s.avg_score || 0;
    curr.count += 1;
    trackMap.set(key, curr);
  }

  const entries = [...trackMap.entries()].map(([trackId, data]) => ({
    id: trackId,
    label: TRACKS.find((t) => t.id === trackId)?.short || trackId,
    avg: Math.round(data.sum / data.count),
    rounds: data.count,
  }));

  if (!entries.length) {
    return (
      <div className="flex h-36 items-center justify-center text-xs text-slate-400">
        No track benchmarks available yet.
      </div>
    );
  }

  return (
    <div className="space-y-3" role="region" aria-label="Track Average Performance Chart">
      {entries.map((item) => (
        <div key={item.id} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">
              {item.label}{' '}
              <span className="text-[11px] text-slate-400">
                ({item.rounds} {item.rounds === 1 ? 'round' : 'rounds'})
              </span>
            </span>
            <span className="font-mono font-semibold text-sky-300">{item.avg}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500"
              style={{ width: `${Math.min(100, Math.max(0, item.avg))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
