"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, LogOut, Settings, Shield } from "lucide-react";

type ProfileForm = {
  displayName: string;
  wakeTime: string;
  sleepTime: string;
  examDate: string;
  calorieTarget: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
  hydrationTargetMl: number;
};

export default function SettingsPage() {
  const router = useRouter();
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const d = await res.json();
          const p = d.profile;
          setForm({
            displayName: p.displayName || "Mikiyas",
            wakeTime: p.wakeTime || "11:00",
            sleepTime: p.sleepTime || "23:00",
            examDate: p.examDate ? String(p.examDate).slice(0, 10) : "2027-06-25",
            calorieTarget: p.calorieTarget || 2500,
            proteinTarget: p.proteinTarget || 150,
            carbTarget: p.carbTarget || 300,
            fatTarget: p.fatTarget || 80,
            hydrationTargetMl: p.hydrationTargetMl || 3000,
          });
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSavedNotice(false);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setSavedNotice(true);
      window.dispatchEvent(new Event("forge:stats_updated"));
    }
    setSaving(false);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  if (loading || !form) {
    return (
      <div className="flex items-center justify-center min-h-[45vh] gap-2 text-sm text-[var(--text-secondary)]">
        <LoaderCircle size={18} className="animate-spin text-cyan-400" />
        <span>Loading settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            Preferences &amp; Targets
          </p>
          <h1 className="text-2xl font-extrabold mt-0.5">Settings</h1>
        </div>
        <button onClick={() => void logout()} className="btn-ghost-navy text-xs text-rose-300">
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </header>

      <form onSubmit={save} className="forge-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <Settings size={16} className="text-cyan-400" />
          <span>Profile, Schedule &amp; Nutrition Targets</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs text-[var(--text-secondary)] font-semibold">Display Name</label>
            <input
              className="forge-input mt-1"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] font-semibold">Exam Target Date</label>
            <input
              type="date"
              className="forge-input mt-1"
              value={form.examDate}
              onChange={(e) => setForm({ ...form, examDate: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] font-semibold">Wake Time (Addis)</label>
            <input
              type="time"
              className="forge-input mt-1"
              value={form.wakeTime}
              onChange={(e) => setForm({ ...form, wakeTime: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] font-semibold">Sleep Time (Addis)</label>
            <input
              type="time"
              className="forge-input mt-1"
              value={form.sleepTime}
              onChange={(e) => setForm({ ...form, sleepTime: e.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-5 pt-2 border-t border-[var(--border)]">
          <div>
            <label className="text-[11px] text-[var(--text-muted)]">Calories</label>
            <input
              type="number"
              className="forge-input mt-1"
              value={form.calorieTarget}
              onChange={(e) => setForm({ ...form, calorieTarget: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--text-muted)]">Protein (g)</label>
            <input
              type="number"
              className="forge-input mt-1"
              value={form.proteinTarget}
              onChange={(e) => setForm({ ...form, proteinTarget: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--text-muted)]">Carbs (g)</label>
            <input
              type="number"
              className="forge-input mt-1"
              value={form.carbTarget}
              onChange={(e) => setForm({ ...form, carbTarget: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--text-muted)]">Fat (g)</label>
            <input
              type="number"
              className="forge-input mt-1"
              value={form.fatTarget}
              onChange={(e) => setForm({ ...form, fatTarget: Number(e.target.value) })}
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="text-[11px] text-[var(--text-muted)]">Water (ml)</label>
            <input
              type="number"
              className="forge-input mt-1"
              value={form.hydrationTargetMl}
              onChange={(e) => setForm({ ...form, hydrationTargetMl: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving} className="btn-cyan text-xs">
            {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}
            <span>Save Changes</span>
          </button>
          {savedNotice ? (
            <span className="text-xs font-bold text-cyan-300">Saved!</span>
          ) : null}
        </div>
      </form>

      {/* V2 Integration Hooks */}
      <section className="forge-card p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <Shield size={16} className="text-amber-400" />
          <span>V2 Integrations (Ready to Connect)</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)]">
            <div className="font-bold">Telegram Accountability Bot</div>
            <div className="text-[var(--text-muted)] mt-0.5">Scheduled for V2 hookup</div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)]">
            <div className="font-bold">Google Calendar Sync</div>
            <div className="text-[var(--text-muted)] mt-0.5">Scheduled for V2 hookup</div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)]">
            <div className="font-bold">Multi-Device Security Panel</div>
            <div className="text-[var(--text-muted)] mt-0.5">Scheduled for V2 hookup</div>
          </div>
        </div>
      </section>
    </div>
  );
}
