import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import type { Candidate } from '../App';

interface WeeklyCandidatesChartProps {
  candidates: Candidate[];
}

interface WeekBucket {
  key: string;
  label: string;
  rangeLabel: string;
  count: number;
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function WeeklyCandidatesChart({ candidates }: WeeklyCandidatesChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const weeks: WeekBucket[] = useMemo(() => {
    const numWeeks = 8;
    const currentWeekStart = getMondayStart(new Date());
    const buckets: WeekBucket[] = [];

    for (let i = numWeeks - 1; i >= 0; i--) {
      const start = new Date(currentWeekStart);
      start.setDate(currentWeekStart.getDate() - i * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);

      const count = candidates.filter((c) => {
        if (!c.parsed_at) return false;
        const parsed = new Date(c.parsed_at);
        if (Number.isNaN(parsed.getTime())) return false;
        return parsed >= start && parsed <= end;
      }).length;

      buckets.push({
        key: start.toISOString().slice(0, 10),
        label: i === 0 ? 'This wk' : formatShortDate(start),
        rangeLabel: `${formatShortDate(start)} – ${formatShortDate(end)}`,
        count
      });
    }

    return buckets;
  }, [candidates]);

  const totalLast8Weeks = weeks.reduce((sum, w) => sum + w.count, 0);
  const thisWeekCount = weeks[weeks.length - 1]?.count || 0;
  const prevWeekCount = weeks[weeks.length - 2]?.count || 0;
  const delta = thisWeekCount - prevWeekCount;

  // SVG dimensions
  const width = 640;
  const height = 220;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(4, ...weeks.map((w) => w.count));
  // Round nice ceiling for Y-axis ticks
  const yCeiling = maxVal <= 5 ? 5 : Math.ceil(maxVal / 5) * 5;
  const yTicks = [0, Math.round(yCeiling / 2), yCeiling];

  const points = weeks.map((w, idx) => {
    const x = padLeft + (idx / Math.max(1, weeks.length - 1)) * chartW;
    const y = padTop + chartH - (w.count / yCeiling) * chartH;
    return { x, y, ...w };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-950 dark:text-white">
              Candidates Added per Week
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Weekly intake trend over the last 8 weeks
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              8-Week Total
            </div>
            <div className="text-lg font-extrabold text-slate-950 dark:text-white leading-tight">
              {totalLast8Weeks}
            </div>
          </div>
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              delta > 0
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : delta < 0
                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {delta > 0 ? `+${delta}` : delta} vs last wk
          </span>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 sm:h-56 overflow-visible select-none"
          role="img"
          aria-label="Candidates added per week line chart"
        >
          <defs>
            <linearGradient id="weeklyCandidatesArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines & Y-axis labels */}
          {yTicks.map((tick) => {
            const y = padTop + chartH - (tick / yCeiling) * chartH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[11px] font-semibold"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="url(#weeklyCandidatesArea)" />}

          {/* Line stroke */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hover vertical guide */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={padTop + chartH}
              className="stroke-blue-400/60"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />
          )}

          {/* Data points & X-axis labels */}
          {points.map((p, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={p.key}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {/* Invisible wider hit target */}
                <rect
                  x={p.x - 28}
                  y={padTop}
                  width={56}
                  height={chartH + padBottom}
                  fill="transparent"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 6 : 4.2}
                  className="fill-white dark:fill-slate-900 stroke-blue-600 transition-all"
                  strokeWidth={isHovered ? 3 : 2.5}
                />
                {/* Value label above point when non-zero or hovered */}
                {(p.count > 0 || isHovered) && (
                  <text
                    x={p.x}
                    y={p.y - 10}
                    textAnchor="middle"
                    className={`text-[11px] font-bold ${
                      isHovered
                        ? 'fill-blue-600 dark:fill-blue-400'
                        : 'fill-slate-600 dark:fill-slate-300'
                    }`}
                  >
                    {p.count}
                  </text>
                )}
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-semibold ${
                    isHovered
                      ? 'fill-blue-600 dark:fill-blue-400'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>

        {activePoint && (
          <div className="mt-1 flex items-center justify-between text-xs px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-200 font-semibold">
            <span>Week of {activePoint.rangeLabel}</span>
            <span>
              {activePoint.count} {activePoint.count === 1 ? 'candidate' : 'candidates'} added
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
