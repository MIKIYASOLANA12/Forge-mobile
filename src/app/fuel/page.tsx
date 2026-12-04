"use client";

import { useEffect, useState } from "react";
import { Droplets, LoaderCircle, Plus, Trash2, Utensils, Zap } from "lucide-react";
import { clsx } from "clsx";

type MealPreset = {
  id: string;
  name: string;
  slot: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  itemsSummary: string;
};

type MealLog = {
  id: string;
  slot: string;
  title: string;
  eatenAt: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
};

type FuelData = {
  dateKey: string;
  targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    hydrationMl: number;
  };
  meals: MealLog[];
  hydration: {
    totalMl: number;
    targetMl: number;
    checkInsCount: number;
  };
  presets: MealPreset[];
};

const SLOTS = [
  { id: "MORNING", label: "Morning", hint: "Breakfast & morning fuel" },
  { id: "MIDDAY", label: "Midday", hint: "Lunch & peak energy" },
  { id: "EVENING", label: "Evening", hint: "Dinner & recovery" },
  { id: "SNACK", label: "Snack", hint: "Pre/post training fuel" },
] as const;

export default function FuelPage() {
  const [data, setData] = useState<FuelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSlot, setActiveSlot] = useState<string>("MORNING");
  const [busy, setBusy] = useState(false);

  // Custom meal form
  const [showCustom, setShowCustom] = useState(false);
  const [title, setTitle] = useState("");
  const [calories, setCalories] = useState(450);
  const [protein, setProtein] = useState(30);
  const [carbs, setCarbs] = useState(50);
  const [fat, setFat] = useState(14);
  const [saveAsPreset, setSaveAsPreset] = useState(true);

  const load = async () => {
    try {
      const res = await fetch("/api/fuel");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const hydrate = async (deltaMl: number) => {
    setBusy(true);
    await fetch("/api/fuel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "HYDRATE", deltaMl }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const logPreset = async (presetId: string) => {
    setBusy(true);
    await fetch("/api/fuel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "LOG_PRESET", presetId, slot: activeSlot }),
    });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const logCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    await fetch("/api/fuel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "LOG_CUSTOM",
        title,
        slot: activeSlot,
        calories,
        protein,
        carbs,
        fat,
        saveAsPreset,
      }),
    });
    setTitle("");
    setShowCustom(false);
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  const deleteMeal = async (id: string) => {
    setBusy(true);
    await fetch(`/api/fuel?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await load();
    window.dispatchEvent(new Event("forge:stats_updated"));
    setBusy(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading nutrition &amp; hydration...</span>
      </div>
    );
  }

  const meals = data?.meals || [];
  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.totalCalories,
      protein: acc.protein + m.totalProtein,
      carbs: acc.carbs + m.totalCarbs,
      fat: acc.fat + m.totalFat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const targets = data?.targets || {
    calories: 2500,
    protein: 150,
    carbs: 300,
    fat: 80,
    hydrationMl: 3000,
  };
  const hydrationMl = data?.hydration?.totalMl || 0;
  const hydrationPct = Math.min(100, Math.round((hydrationMl / targets.hydrationMl) * 100));

  const slotPresets = (data?.presets || []).filter((p) => p.slot === activeSlot);
  const slotMeals = meals.filter((m) => m.slot === activeSlot);

  const macroBars = [
    { label: "Calories", value: Math.round(totals.calories), target: targets.calories, unit: "kcal", barClass: "from-amber-400 to-amber-500" },
    { label: "Protein", value: Math.round(totals.protein), target: targets.protein, unit: "g", barClass: "from-cyan-400 to-blue-500" },
    { label: "Carbs", value: Math.round(totals.carbs), target: targets.carbs, unit: "g", barClass: "from-sky-400 to-indigo-500" },
    { label: "Fat", value: Math.round(totals.fat), target: targets.fat, unit: "g", barClass: "from-indigo-400 to-violet-500" },
  ];

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Priority 4 · Food &amp; Nutrition
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Daily Fuel &amp; Hydration</h1>
        </div>
        <button onClick={() => setShowCustom((v) => !v)} className="btn-cyan text-xs">
          <Plus size={15} />
          <span>Custom Meal</span>
        </button>
      </header>

      {/* Macros Overview */}
      <section className="forge-card p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {macroBars.map((m) => {
          const pct = Math.min(100, Math.round((m.value / Math.max(1, m.target)) * 100));
          return (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-bold">{m.label}</span>
                <span className="text-[var(--text-muted)]">
                  {m.value}/{m.target}
                  {m.unit}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${m.barClass} transition-all duration-300`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* Daily Hydration Check-in */}
      <section className="forge-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center">
              <Droplets size={18} />
            </div>
            <div>
              <div className="text-sm font-extrabold">Hydration Check-In</div>
              <div className="text-xs text-[var(--text-muted)]">
                {hydrationMl} ml / {targets.hydrationMl} ml ({hydrationPct}%)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              disabled={busy}
              onClick={() => void hydrate(250)}
              className="px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-xs font-extrabold text-cyan-200 cursor-pointer"
            >
              +250ml
            </button>
            <button
              disabled={busy}
              onClick={() => void hydrate(500)}
              className="px-3 py-2 rounded-xl bg-blue-500/15 border border-blue-400/30 text-xs font-extrabold text-blue-200 cursor-pointer"
            >
              +500ml
            </button>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-300"
            style={{ width: `${hydrationPct}%` }}
          />
        </div>
      </section>

      {/* Custom Meal Form */}
      {showCustom ? (
        <section className="forge-card p-4 sm:p-5 border-cyan-400/30">
          <h2 className="text-sm font-extrabold mb-3">Log Custom Meal ({activeSlot})</h2>
          <form onSubmit={logCustom} className="space-y-3">
            <input
              required
              className="forge-input"
              placeholder="Meal name (e.g. Scrambled Eggs + Avocado Toast)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Calories</label>
                <input
                  type="number"
                  className="forge-input mt-1"
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Protein (g)</label>
                <input
                  type="number"
                  className="forge-input mt-1"
                  value={protein}
                  onChange={(e) => setProtein(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Carbs (g)</label>
                <input
                  type="number"
                  className="forge-input mt-1"
                  value={carbs}
                  onChange={(e) => setCarbs(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Fat (g)</label>
                <input
                  type="number"
                  className="forge-input mt-1"
                  value={fat}
                  onChange={(e) => setFat(Number(e.target.value))}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={saveAsPreset}
                onChange={(e) => setSaveAsPreset(e.target.checked)}
              />
              Save as 1-tap staple preset for {activeSlot.toLowerCase()}
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={busy} className="btn-cyan text-xs">
                Save Meal
              </button>
              <button
                type="button"
                onClick={() => setShowCustom(false)}
                className="btn-ghost-navy text-xs"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Time-of-Day Slot Selector */}
      <div className="grid grid-cols-4 gap-2">
        {SLOTS.map((slot) => {
          const active = activeSlot === slot.id;
          const count = meals.filter((m) => m.slot === slot.id).length;
          return (
            <button
              key={slot.id}
              onClick={() => setActiveSlot(slot.id)}
              className={clsx(
                "p-2.5 rounded-xl border text-center transition-all cursor-pointer",
                active
                  ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-200"
                  : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-secondary)]"
              )}
            >
              <div className="text-xs font-extrabold">{slot.label}</div>
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{count} logged</div>
            </button>
          );
        })}
      </div>

      {/* 1-Tap Staple Presets + Logged Meals for Selected Slot */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="forge-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Zap size={13} /> 1-Tap Staple Presets
            </h3>
            <span className="text-[11px] text-[var(--text-muted)]">{activeSlot}</span>
          </div>
          <div className="space-y-2">
            {slotPresets.map((preset) => (
              <button
                key={preset.id}
                disabled={busy}
                onClick={() => void logPreset(preset.id)}
                className="w-full p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] hover:border-cyan-400/40 text-left flex items-center justify-between gap-3 transition-all cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{preset.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {preset.itemsSummary}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-extrabold text-amber-300">{preset.calories} kcal</div>
                  <div className="text-[10px] text-cyan-300">{preset.protein}g P</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="forge-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
              <Utensils size={13} /> Logged in {activeSlot}
            </h3>
          </div>
          <div className="space-y-2">
            {slotMeals.length ? (
              slotMeals.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{m.title}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {m.totalCalories} kcal · P {m.totalProtein}g · C {m.totalCarbs}g · F {m.totalFat}g
                    </div>
                  </div>
                  <button
                    onClick={() => void deleteMeal(m.id)}
                    aria-label={`Delete ${m.title}`}
                    className="p-2 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--text-muted)] py-4">
                Nothing logged for {activeSlot.toLowerCase()} yet. Tap a preset to log in 1 tap.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
