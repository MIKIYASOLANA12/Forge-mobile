"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, Circle, HeartHandshake, LoaderCircle, Plus, Sparkles } from "lucide-react";
import { clsx } from "clsx";
import { LearnHubSwitcher } from "@/components/layout/LearnHubSwitcher";

type ScriptureItem = {
  id: string;
  order: number;
  reference: string;
  theme: string | null;
  prayerFocus: string | null;
  status: string;
};

type FaithData = {
  dateKey: string;
  currentPassage: ScriptureItem | null;
  upcoming: ScriptureItem[];
  completed: ScriptureItem[];
  todayCheckIn: {
    scriptureDone: boolean;
    prayerDone: boolean;
    reflectionText: string | null;
  } | null;
};

export default function FaithPage() {
  const [data, setData] = useState<FaithData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reflection, setReflection] = useState("");
  const [saving, setSaving] = useState(false);
  const [newRef, setNewRef] = useState("");
  const [newTheme, setNewTheme] = useState("");

  const load = async () => {
    try {
      const res = await fetch("/api/faith");
      if (res.ok) {
        const d: FaithData = await res.json();
        setData(d);
        setReflection(d.todayCheckIn?.reflectionText || "");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateCheckIn = async (patch: {
    scriptureDone?: boolean;
    prayerDone?: boolean;
    reflectionText?: string;
    completePassageId?: string;
  }) => {
    setSaving(true);
    await fetch("/api/faith", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setSaving(false);
  };

  const addPassage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRef.trim()) return;
    setSaving(true);
    await fetch("/api/faith", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_PASSAGE", reference: newRef, theme: newTheme }),
    });
    setNewRef("");
    setNewTheme("");
    await load();
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-amber-400" />
        <span>Loading Faith & Prayer...</span>
      </div>
    );
  }

  const scriptureDone = Boolean(data?.todayCheckIn?.scriptureDone);
  const prayerDone = Boolean(data?.todayCheckIn?.prayerDone);

  return (
    <div className="space-y-5">
      <LearnHubSwitcher />

      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Priority 1 · Spiritual Foundation
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Faith & Reflection</h1>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
          <HeartHandshake size={20} />
        </div>
      </header>

      {/* Current Passage Card */}
      <section className="forge-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Today&apos;s Reading
            </span>
            <h2 className="text-xl font-extrabold mt-1">
              {data?.currentPassage?.reference || "All queued passages completed!"}
            </h2>
            {data?.currentPassage?.theme ? (
              <p className="text-xs text-amber-300 font-semibold mt-0.5">
                {data.currentPassage.theme}
              </p>
            ) : null}
          </div>
          <BookOpen size={22} className="text-cyan-400 shrink-0" />
        </div>

        {data?.currentPassage?.prayerFocus ? (
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] text-xs text-[var(--text-secondary)]">
            <span className="font-bold text-amber-300">Prayer Focus: </span>
            {data.currentPassage.prayerFocus}
          </div>
        ) : null}

        {/* Two Bite-Sized Check-in Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            disabled={saving}
            onClick={() => void updateCheckIn({ scriptureDone: !scriptureDone })}
            className={clsx(
              "min-h-[48px] rounded-xl px-3 font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer",
              scriptureDone
                ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-200"
                : "bg-[var(--bg-elevated)] border-[var(--border)] text-[var(--text-primary)]"
            )}
          >
            <Check size={15} className={scriptureDone ? "text-cyan-400" : "text-[var(--text-muted)]"} />
            <span>Scripture Read</span>
          </button>

          <button
            disabled={saving}
            onClick={() => void updateCheckIn({ prayerDone: !prayerDone })}
            className={clsx(
              "min-h-[48px] rounded-xl px-3 font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer",
              prayerDone
                ? "bg-amber-500/15 border-amber-400/40 text-amber-200"
                : "bg-[var(--bg-elevated)] border-[var(--border)] text-[var(--text-primary)]"
            )}
          >
            <Sparkles size={15} className={prayerDone ? "text-amber-400" : "text-[var(--text-muted)]"} />
            <span>Prayer Complete</span>
          </button>
        </div>

        {/* Reflection Note + Advance */}
        <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Short Daily Reflection
          </label>
          <textarea
            rows={3}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="One truth or commitment from today's passage..."
            className="forge-input py-2.5 min-h-[84px]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              disabled={saving}
              onClick={() => void updateCheckIn({ reflectionText: reflection })}
              className="btn-ghost-navy text-xs"
            >
              Save Reflection
            </button>
            {data?.currentPassage ? (
              <button
                disabled={saving}
                onClick={() =>
                  void updateCheckIn({
                    scriptureDone: true,
                    prayerDone: true,
                    reflectionText: reflection,
                    completePassageId: data.currentPassage?.id,
                  })
                }
                className="btn-gold text-xs flex-1"
              >
                <Check size={15} />
                <span>Complete &amp; Next Passage</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Queue + Add Passage */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="forge-card p-4 space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Upcoming Queue
          </h3>
          <div className="space-y-2">
            {data?.upcoming.length ? (
              data.upcoming.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Circle size={11} className="text-cyan-400" />
                    {item.reference}
                  </span>
                  <span className="text-[var(--text-muted)]">{item.theme || ""}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--text-muted)]">No queued passages left.</p>
            )}
          </div>
        </section>

        <section className="forge-card p-4 space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Add to Reading Plan
          </h3>
          <form onSubmit={addPassage} className="space-y-2.5">
            <input
              className="forge-input"
              placeholder="e.g. Romans 8:1-17"
              value={newRef}
              onChange={(e) => setNewRef(e.target.value)}
            />
            <input
              className="forge-input"
              placeholder="Theme (optional)"
              value={newTheme}
              onChange={(e) => setNewTheme(e.target.value)}
            />
            <button type="submit" disabled={saving} className="btn-cyan w-full text-xs">
              <Plus size={15} />
              <span>Add Passage</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
