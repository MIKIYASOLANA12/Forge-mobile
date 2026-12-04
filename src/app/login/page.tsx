"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Flame, LoaderCircle, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("mikiyas@forge.local");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 bg-[var(--bg-base)]">
      <div className="w-full max-w-sm forge-card p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_24px_rgba(6,182,212,0.3)]">
            <span className="text-lg font-black text-slate-950">F</span>
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">FORGE Mobile</h1>
            <p className="text-xs text-[var(--text-secondary)]">6-Priority Life Management OS</p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/20 text-xs text-amber-200 mb-6">
          <Flame size={14} className="text-amber-400 shrink-0" />
          <span>Sign in to access your daily focus & streaks.</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="forge-input"
              placeholder="mikiyas@forge.local"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock size={15} className="absolute left-3.5 top-3.5 text-[var(--text-muted)]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="forge-input pl-10"
                placeholder="Enter password"
              />
            </div>
          </div>

          {error ? (
            <p className="text-xs font-medium text-[var(--danger)]">{error}</p>
          ) : null}

          <button type="submit" disabled={loading} className="btn-cyan w-full">
            {loading ? <LoaderCircle size={17} className="animate-spin" /> : <ArrowRight size={17} />}
            <span>{loading ? "Signing in..." : "Enter Forge"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
