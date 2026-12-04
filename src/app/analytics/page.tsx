"use client";

import { useEffect, useState } from "react";
import { Award, BarChart3, CalendarDays, Flame, LoaderCircle, Zap } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type DayEntry = {
  dateKey: string;
  score: number;
  faithScore: number;
  academicsScore: number;
  trainingScore: number;
  nutritionScore: number;
  growthScore: number;
  codingScore: number;
  xpEarned: number;
};

type AnalyticsData = {
  profile: {
    totalXp: number;
    level: number;
    currentStreak: number;
    longestStreak: number;
  };
  summary: {
    avgScore: number;
    activeDaysCount: number;
    perfectDaysCount: number;
  };
  pillarAverages: Array<{ pillar: string; short: string; score: number }>;
  calendar: DayEntry[];
  trend14Days: DayEntry[];
};

const PILLAR_COLORS = ["#f59e0b", "#3b82f6", "#06b6d4", "#38bdf8", "#6366f1", "#8b5cf6"];

function getConsistencyTileColor(score: number): string {
  if (score >= 90) return "#f59e0b"; // Gold peak day
  if (score >= 70) return "#06b6d4"; // Electric cyan
  if (score >= 40) return "#2563eb"; // Electric blue
  if (score > 0) return "#1e3a8a"; // Deep blue
  return "#141e33"; // Empty navy slate
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState<DayEntry | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/analytics");
        if (res.ok) setData(await res.json());
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading Analytics...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="forge-card p-6 text-center text-sm text-[var(--text-secondary)]">
        Unable to load analytics right now.
      </div>
    );
  }

  const trendChartData = data.trend14Days.map((d) => ({
    day: d.dateKey.slice(5),
    score: Math.round(d.score),
    xp: d.xpEarned,
  }));

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            Analytics · Consistency &amp; Momentum
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Progress &amp; Consistency</h1>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
          <BarChart3 size={20} />
        </div>
      </header>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="forge-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-300">
            <Flame size={13} /> Current Streak
          </div>
          <div className="text-2xl font-black mt-1">{data.profile.currentStreak}d</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Best: {data.profile.longestStreak}d
          </div>
        </div>

        <div className="forge-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-cyan-300">
            <Zap size={13} /> Total XP
          </div>
          <div className="text-2xl font-black mt-1">{data.profile.totalXp.toLocaleString()}</div>
          <div className="text-[11px] text-[var(--text-muted)]">Level {data.profile.level}</div>
        </div>

        <div className="forge-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-blue-300">
            <CalendarDays size={13} /> Avg Score
          </div>
          <div className="text-2xl font-black mt-1">{data.summary.avgScore}%</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {data.summary.activeDaysCount} active days
          </div>
        </div>

        <div className="forge-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-300">
            <Award size={13} /> Peak Days
          </div>
          <div className="text-2xl font-black mt-1">{data.summary.perfectDaysCount}</div>
          <div className="text-[11px] text-[var(--text-muted)]">90%+ score</div>
        </div>
      </div>

      {/* GitHub-Style Consistency Calendar (Zero Green) */}
      <section className="forge-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              Consistency Calendar (Last 13 Weeks)
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {hoveredDay
                ? `${hoveredDay.dateKey}: ${Math.round(hoveredDay.score)}% consistency · +${hoveredDay.xpEarned} XP`
                : "Tap or hover any tile to inspect that day's score"}
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
            <span>0%</span>
            {[0, 20, 50, 75, 95].map((s) => (
              <span
                key={s}
                className="w-3 h-3 rounded-[3px]"
                style={{ backgroundColor: getConsistencyTileColor(s) }}
              />
            ))}
            <span>100%</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
            {data.calendar.map((day) => (
              <button
                key={day.dateKey}
                type="button"
                onMouseEnter={() => setHoveredDay(day)}
                onClick={() => setHoveredDay(day)}
                title={`${day.dateKey}: ${Math.round(day.score)}%`}
                className="w-4 h-4 rounded-[4px] border border-white/5 transition-transform hover:scale-110 cursor-pointer"
                style={{ backgroundColor: getConsistencyTileColor(day.score) }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Progress Graphs */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="forge-card p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              14-Day Consistency Trend
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Daily weighted completion %</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendChartData}>
                <defs>
                  <linearGradient id="cyanArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0d1424",
                    border: "1px solid rgba(56,189,248,0.3)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f1f5f9",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fill="url(#cyanArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="forge-card p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              6-Pillar Balance (14-Day Avg)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Consistency across Priorities 1–6
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.pillarAverages}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis
                  dataKey="pillar"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0d1424",
                    border: "1px solid rgba(56,189,248,0.3)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f1f5f9",
                  }}
                />
                <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                  {data.pillarAverages.map((_, idx) => (
                    <Cell key={idx} fill={PILLAR_COLORS[idx % PILLAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
