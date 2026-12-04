"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Check, Dumbbell, LoaderCircle, MapPin, Timer, X } from "lucide-react";
import { clsx } from "clsx";
import { DAY_NAMES, DAY_SHORT_NAMES } from "@/lib/time/addisTime";

type Exercise = {
  id: string;
  name: string;
  order: number;
  targetMuscle: string | null;
  targetSets: number;
  targetReps: string;
  targetDurationSeconds: number | null;
  equipment: string | null;
  cue: string | null;
  isTimed: boolean;
};

type WorkoutDay = {
  id: string;
  dayOfWeek: number;
  title: string;
  location: string;
  targetBodyParts: string;
  focusBadgesJson: string;
  isRecovery: boolean;
  exercises: Exercise[];
};

type TrainData = {
  dateKey: string;
  calendarDayName: string;
  assignedDayOfWeek: number;
  isRescheduled: boolean;
  overrideNote: string | null;
  todayPlan: WorkoutDay | null;
  weeklySplit: WorkoutDay[];
  sessionLog: {
    completed: boolean;
    durationMinutes: number;
  } | null;
  completedExerciseIds: string[];
};

export default function TrainPage() {
  const [data, setData] = useState<TrainData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showReschedule, setShowReschedule] = useState(false);

  const load = async () => {
    try {
      const res = await fetch("/api/train");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleExercise = async (exerciseId: string) => {
    setBusy(true);
    await fetch("/api/train", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_EXERCISE", exerciseId }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const toggleCompleteSession = async () => {
    setBusy(true);
    await fetch("/api/train", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "COMPLETE_SESSION",
        completed: !data?.sessionLog?.completed,
      }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const rescheduleTo = async (dayOfWeek: number) => {
    setBusy(true);
    await fetch("/api/train", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignedDayOfWeek: dayOfWeek }),
    });
    setShowReschedule(false);
    await load();
    setBusy(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading workout split...</span>
      </div>
    );
  }

  const plan = data?.todayPlan;
  const completedSet = new Set(data?.completedExerciseIds || []);
  const isDone = Boolean(data?.sessionLog?.completed);
  let focusBadges: string[] = [];
  if (plan?.focusBadgesJson) {
    try {
      focusBadges = JSON.parse(plan.focusBadgesJson);
    } catch {}
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            Priority 3 · Sports &amp; Training
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Today&apos;s Workout</h1>
        </div>
        <button
          onClick={() => setShowReschedule((v) => !v)}
          className="btn-ghost-navy text-xs"
        >
          <CalendarClock size={15} className="text-amber-400" />
          <span>Reschedule</span>
        </button>
      </header>

      {/* Reschedule Sheet */}
      {showReschedule ? (
        <section className="forge-card p-4 border-amber-400/35 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-amber-300">
                Assign Another Training Day to Today
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Swap today ({data?.calendarDayName}) to any day in your 7-day split.
              </p>
            </div>
            <button
              onClick={() => setShowReschedule(false)}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data?.weeklySplit.map((day) => {
              const selected = day.dayOfWeek === data.assignedDayOfWeek;
              return (
                <button
                  key={day.id}
                  disabled={busy}
                  onClick={() => void rescheduleTo(day.dayOfWeek)}
                  className={clsx(
                    "p-3 rounded-xl border text-left transition-all cursor-pointer",
                    selected
                      ? "bg-cyan-500/15 border-cyan-400/50"
                      : "bg-[var(--bg-elevated)] border-[var(--border)] hover:border-cyan-400/30"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-cyan-300">{DAY_NAMES[day.dayOfWeek]}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)]">
                      {day.location}
                    </span>
                  </div>
                  <div className="text-sm font-bold mt-1">{day.title}</div>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Hero Workout Card */}
      {plan ? (
        <section className="forge-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                  <MapPin size={11} /> {plan.location}
                </span>
                {data?.isRescheduled ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                    Rescheduled
                  </span>
                ) : null}
              </div>
              <h2 className="text-xl font-extrabold">{plan.title}</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{plan.targetBodyParts}</p>
            </div>

            <button
              disabled={busy}
              onClick={() => void toggleCompleteSession()}
              className={clsx(
                "min-h-[44px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer",
                isDone
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                  : "btn-cyan"
              )}
            >
              <Check size={16} />
              <span>{isDone ? "Session Completed" : "1-Tap Complete"}</span>
            </button>
          </div>

          {focusBadges.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {focusBadges.map((b) => (
                <span
                  key={b}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] text-[11px] font-semibold text-[var(--text-secondary)]"
                >
                  {b}
                </span>
              ))}
            </div>
          ) : null}

          {/* Exercise Cards */}
          <div className="space-y-2.5 pt-2">
            {plan.exercises.map((ex) => {
              const checked = completedSet.has(ex.id);
              return (
                <button
                  key={ex.id}
                  disabled={busy}
                  onClick={() => void toggleExercise(ex.id)}
                  className={clsx(
                    "w-full p-3.5 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 cursor-pointer",
                    checked
                      ? "bg-cyan-500/10 border-cyan-400/35"
                      : "bg-[var(--bg-elevated)] border-[var(--border)] hover:border-cyan-400/30"
                  )}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[var(--text-primary)]">
                        {ex.name}
                      </span>
                      {ex.equipment ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--bg-surface)] text-[var(--text-muted)]">
                          {ex.equipment}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-3 text-xs font-bold text-cyan-300">
                      <span>
                        {ex.targetSets} sets × {ex.targetReps}
                      </span>
                      {ex.isTimed ? (
                        <span className="flex items-center gap-1 text-amber-300">
                          <Timer size={12} /> Timed
                        </span>
                      ) : null}
                    </div>

                    {ex.cue ? (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {ex.cue}
                      </p>
                    ) : null}
                  </div>

                  <span
                    className={clsx(
                      "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors",
                      checked ? "bg-cyan-400 text-slate-950" : "border border-slate-600"
                    )}
                  >
                    {checked ? <Check size={14} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Weekly Split Strip */}
      <section className="forge-card p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          <Dumbbell size={14} className="text-cyan-400" />
          <span>Weekly Split</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {data?.weeklySplit.map((day) => {
            const active = day.dayOfWeek === data.assignedDayOfWeek;
            return (
              <button
                key={day.id}
                onClick={() => void rescheduleTo(day.dayOfWeek)}
                title={`Switch today to ${day.title}`}
                className={clsx(
                  "p-2 rounded-xl border text-center transition-all cursor-pointer",
                  active
                    ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200"
                    : "bg-[var(--bg-elevated)] border-[var(--border)] text-[var(--text-muted)] hover:text-white"
                )}
              >
                <div className="text-[10px] font-extrabold">{DAY_SHORT_NAMES[day.dayOfWeek]}</div>
                <div className="text-[9px] mt-0.5 truncate">{day.location}</div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
