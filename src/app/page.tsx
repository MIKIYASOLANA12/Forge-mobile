"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookMarked,
  Check,
  ChevronRight,
  Code2,
  Droplets,
  Dumbbell,
  Flame,
  GraduationCap,
  HeartHandshake,
  LoaderCircle,
  Sparkles,
  Utensils,
} from "lucide-react";
import { clsx } from "clsx";

type TodayPayload = {
  dateKey: string;
  dayName: string;
  examDaysLeft: number;
  profile: {
    displayName: string;
    totalXp: number;
    level: number;
    currentStreak: number;
    examDate: string;
  };
  consistency: {
    score: number;
    faithScore: number;
    academicsScore: number;
    trainingScore: number;
    nutritionScore: number;
    growthScore: number;
    codingScore: number;
    xpEarned: number;
  };
  pillars: {
    faith: {
      currentScripture: { id: string; reference: string; theme: string | null } | null;
      done: boolean;
    };
    academics: {
      todayBlocks: Array<{
        id: string;
        title: string;
        plannedMinutes: number;
        completed: boolean;
        subject: { name: string };
      }>;
      completedCount: number;
      totalCount: number;
    };
    training: {
      workoutPlan: { id: string; title: string; location: string; targetBodyParts: string } | null;
      rescheduledFrom: string | null;
      done: boolean;
    };
    nutrition: {
      caloriesToday: number;
      calorieTarget: number;
      proteinToday: number;
      proteinTarget: number;
      mealsCount: number;
      hydrationMl: number;
      hydrationTargetMl: number;
    };
    growth: {
      activeBook: { id: string; title: string; currentPage: number; totalPages: number } | null;
      pagesReadToday: number;
    };
    coding: {
      todaySessions: Array<{ id: string; title: string; minutes: number; completed: boolean }>;
      completedCount: number;
      totalCount: number;
      activeProjectsCount: number;
    };
  };
};

function notifyStatsUpdated() {
  window.dispatchEvent(new Event("forge:stats_updated"));
}

export default function TodayPage() {
  const [data, setData] = useState<TodayPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch("/api/today");
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const quickCompleteFaith = async () => {
    if (!data) return;
    setBusyKey("faith");
    await fetch("/api/faith", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scriptureDone: true,
        prayerDone: true,
        completePassageId: data.pillars.faith.currentScripture?.id,
      }),
    });
    await load();
    notifyStatsUpdated();
    setBusyKey(null);
  };

  const quickToggleStudyBlock = async (blockId: string) => {
    setBusyKey(blockId);
    await fetch("/api/academics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_BLOCK", blockId }),
    });
    await load();
    notifyStatsUpdated();
    setBusyKey(null);
  };

  const quickCompleteWorkout = async () => {
    setBusyKey("train");
    await fetch("/api/train", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "COMPLETE_SESSION", completed: !data?.pillars.training.done }),
    });
    await load();
    notifyStatsUpdated();
    setBusyKey(null);
  };

  const quickHydrate = async () => {
    setBusyKey("hydrate");
    await fetch("/api/fuel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "HYDRATE", deltaMl: 250 }),
    });
    await load();
    notifyStatsUpdated();
    setBusyKey(null);
  };

  const quickToggleCoding = async (sessionId: string) => {
    setBusyKey(sessionId);
    await fetch("/api/coding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_SESSION", sessionId }),
    });
    await load();
    notifyStatsUpdated();
    setBusyKey(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[55vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading today&apos;s path...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="forge-card p-6 text-center text-sm text-[var(--text-secondary)]">
        Could not load today&apos;s data. Make sure your database is connected and seeded.
      </div>
    );
  }

  const score = Math.round(data.consistency.score);
  const examDaysLeft = data.examDaysLeft;

  // Determine Next Up priority action
  let nextUp = {
    title: "All 6 priorities moving forward",
    subtitle: "Keep compounding your streak today.",
    href: "/analytics",
    tag: "Momentum",
  };
  if (!data.pillars.faith.done) {
    nextUp = {
      title: data.pillars.faith.currentScripture?.reference || "Daily Scripture & Prayer",
      subtitle: "Priority 1 · Start grounded in 5 minutes",
      href: "/faith",
      tag: "P1 Faith",
    };
  } else if (data.pillars.academics.completedCount < data.pillars.academics.totalCount) {
    const nextBlock = data.pillars.academics.todayBlocks.find((b) => !b.completed);
    nextUp = {
      title: nextBlock?.title || "Grade 12 Study Block",
      subtitle: `Priority 2 · ${nextBlock?.plannedMinutes || 45} min focused study`,
      href: "/academics",
      tag: "P2 Study",
    };
  } else if (!data.pillars.training.done) {
    nextUp = {
      title: data.pillars.training.workoutPlan?.title || "Today's Training",
      subtitle: `Priority 3 · ${data.pillars.training.workoutPlan?.location || "HOME"} session`,
      href: "/train",
      tag: "P3 Train",
    };
  }

  return (
    <div className="space-y-5">
      {/* Hero Progress Banner */}
      <section className="forge-card p-5 bg-gradient-to-br from-[#0d1424] via-[#101b33] to-[#132240] border-cyan-500/20">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              {data.dayName} · {data.dateKey}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              Hey {data.profile.displayName}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              {examDaysLeft} days to exam · +{data.consistency.xpEarned} XP earned today
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-500/15 border border-amber-400/30">
              <Flame size={16} className="text-amber-400" />
              <span className="text-lg font-black text-amber-300">{score}%</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">Daily Score</div>
          </div>
        </div>

        {/* Daily Progress Bar */}
        <div className="mt-4">
          <div className="h-3 w-full rounded-full bg-[var(--bg-base)] overflow-hidden border border-[var(--border)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-amber-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, score))}%` }}
            />
          </div>
        </div>

        {/* Next Up Action */}
        <Link
          href={nextUp.href}
          className="mt-4 flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--bg-base)]/75 border border-cyan-400/25 hover:border-cyan-400/50 transition-colors"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                {nextUp.tag}
              </span>
              <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                <Sparkles size={11} /> Next Up
              </span>
            </div>
            <div className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate mt-1">
              {nextUp.title}
            </div>
            <div className="text-xs text-[var(--text-secondary)] truncate">{nextUp.subtitle}</div>
          </div>
          <ChevronRight size={18} className="text-cyan-400 shrink-0" />
        </Link>
      </section>

      {/* Ordered 6-Priority Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2">
        {/* P1: Faith */}
        <section className="forge-card p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
                <HeartHandshake size={18} />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Priority 1 · Faith
                </div>
                <div className="text-sm font-bold">
                  {data.pillars.faith.currentScripture?.reference || "Daily Scripture & Prayer"}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-[var(--text-muted)]">
              {Math.round(data.consistency.faithScore)}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void quickCompleteFaith()}
              disabled={busyKey === "faith" || data.pillars.faith.done}
              className={clsx(
                "flex-1 min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                data.pillars.faith.done
                  ? "bg-cyan-500/15 text-cyan-300 border border-cyan-400/30"
                  : "btn-gold"
              )}
            >
              <Check size={15} />
              <span>{data.pillars.faith.done ? "Completed Today" : "1-Tap Read & Pray"}</span>
            </button>
            <Link href="/faith" className="btn-ghost-navy text-xs px-3">
              Open
            </Link>
          </div>
        </section>

        {/* P2: Academics */}
        <section className="forge-card p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-300 flex items-center justify-center">
                <GraduationCap size={18} />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                  Priority 2 · Academics
                </div>
                <div className="text-sm font-bold">
                  {data.pillars.academics.completedCount}/{data.pillars.academics.totalCount} Study Blocks
                </div>
              </div>
            </div>
            <Link href="/academics" className="text-xs font-bold text-cyan-400">
              All 6 Subjects
            </Link>
          </div>

          <div className="space-y-2">
            {data.pillars.academics.todayBlocks.slice(0, 2).map((block) => (
              <button
                key={block.id}
                onClick={() => void quickToggleStudyBlock(block.id)}
                disabled={busyKey === block.id}
                className={clsx(
                  "w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer",
                  block.completed
                    ? "bg-cyan-500/10 border-cyan-400/30 text-cyan-200"
                    : "bg-[var(--bg-elevated)] border-[var(--border)] text-[var(--text-primary)]"
                )}
              >
                <span className="truncate pr-2">{block.title}</span>
                <span
                  className={clsx(
                    "w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                    block.completed ? "bg-cyan-400 text-slate-950" : "border border-slate-600"
                  )}
                >
                  {block.completed ? <Check size={12} /> : null}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* P3: Sports & Training */}
        <section className="forge-card p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center">
                <Dumbbell size={18} />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Priority 3 · Training
                </div>
                <div className="text-sm font-bold">
                  {data.pillars.training.workoutPlan?.title || "Workout Split"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {data.pillars.training.workoutPlan?.location || "HOME"}
                  {data.pillars.training.rescheduledFrom ? " · Rescheduled" : ""}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void quickCompleteWorkout()}
              disabled={busyKey === "train"}
              className={clsx(
                "flex-1 min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer",
                data.pillars.training.done
                  ? "bg-cyan-500/15 text-cyan-300 border border-cyan-400/30"
                  : "btn-cyan"
              )}
            >
              <Check size={15} />
              <span>{data.pillars.training.done ? "Workout Complete" : "1-Tap Complete"}</span>
            </button>
            <Link href="/train" className="btn-ghost-navy text-xs px-3">
              Split
            </Link>
          </div>
        </section>

        {/* P4: Food & Nutrition */}
        <section className="forge-card p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center">
                <Utensils size={18} />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Priority 4 · Nutrition
                </div>
                <div className="text-sm font-bold">
                  {data.pillars.nutrition.caloriesToday} / {data.pillars.nutrition.calorieTarget} kcal
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {data.pillars.nutrition.proteinToday}g protein · {data.pillars.nutrition.hydrationMl}ml water
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void quickHydrate()}
              disabled={busyKey === "hydrate"}
              className="flex-1 min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] hover:border-cyan-400/40 text-xs font-bold text-cyan-300 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Droplets size={14} />
              <span>+250ml Water</span>
            </button>
            <Link href="/fuel" className="btn-ghost-navy text-xs px-3">
              Log Meal
            </Link>
          </div>
        </section>

        {/* P5: Personal Growth */}
        <section className="forge-card p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
                <BookMarked size={18} />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                  Priority 5 · Growth
                </div>
                <div className="text-sm font-bold">
                  {data.pillars.growth.activeBook?.title || "Pick a Book"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {data.pillars.growth.activeBook
                    ? `Page ${data.pillars.growth.activeBook.currentPage}/${data.pillars.growth.activeBook.totalPages} · ${data.pillars.growth.pagesReadToday}p today`
                    : "Reading tracker & AI Companion"}
                </div>
              </div>
            </div>
          </div>

          <Link href="/growth" className="btn-ghost-navy w-full text-xs justify-between">
            <span>Reading, Takeaways & AI Companion</span>
            <ChevronRight size={15} />
          </Link>
        </section>

        {/* P6: Coding & Tech */}
        <section className="forge-card p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-300 flex items-center justify-center">
                <Code2 size={18} />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                  Priority 6 · Coding & Tech
                </div>
                <div className="text-sm font-bold">
                  {data.pillars.coding.activeProjectsCount} Active Project
                  {data.pillars.coding.activeProjectsCount === 1 ? "" : "s"}
                </div>
              </div>
            </div>
            <Link href="/coding" className="text-xs font-bold text-cyan-400">
              Open
            </Link>
          </div>

          {data.pillars.coding.todaySessions[0] ? (
            <button
              onClick={() => void quickToggleCoding(data.pillars.coding.todaySessions[0].id)}
              disabled={busyKey === data.pillars.coding.todaySessions[0].id}
              className={clsx(
                "w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left text-xs font-semibold cursor-pointer",
                data.pillars.coding.todaySessions[0].completed
                  ? "bg-cyan-500/10 border-cyan-400/30 text-cyan-200"
                  : "bg-[var(--bg-elevated)] border-[var(--border)] text-[var(--text-primary)]"
              )}
            >
              <span className="truncate pr-2">
                {data.pillars.coding.todaySessions[0].title}
              </span>
              <span
                className={clsx(
                  "w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                  data.pillars.coding.todaySessions[0].completed
                    ? "bg-cyan-400 text-slate-950"
                    : "border border-slate-600"
                )}
              >
                {data.pillars.coding.todaySessions[0].completed ? <Check size={12} /> : null}
              </span>
            </button>
          ) : (
            <Link href="/coding" className="btn-ghost-navy w-full text-xs justify-between">
              <span>Schedule a Coding Block</span>
              <ChevronRight size={15} />
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
