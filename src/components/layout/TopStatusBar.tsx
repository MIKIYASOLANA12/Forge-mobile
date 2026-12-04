"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Clock, Flame, Settings, Zap } from "lucide-react";
import { getAddisTimeComponents } from "@/lib/time/addisTime";

interface TopStatusBarProps {
  totalXp: number;
  currentStreak: number;
}

export function TopStatusBar({ totalXp, currentStreak }: TopStatusBarProps) {
  const [timeText, setTimeText] = useState<string>("");
  const [ethText, setEthText] = useState<string>("");

  useEffect(() => {
    const syncClock = () => {
      const addis = getAddisTimeComponents();
      setTimeText(addis.formatted12h);
      setEthText(addis.ethiopianTime.formattedAmharic);
    };
    syncClock();
    const timer = setInterval(syncClock, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[var(--border)] bg-[var(--bg-base)]/90 backdrop-blur-md">
      <div className="h-full max-w-5xl mx-auto px-4 flex items-center justify-between gap-2">
        {/* Left: Brand on mobile / Addis Clock */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="md:hidden w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shrink-0">
            <span className="text-xs font-black text-slate-950">F</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border)] text-xs text-[var(--text-secondary)] truncate">
            <Clock size={12} className="text-cyan-400 shrink-0" />
            <span className="font-semibold text-[var(--text-primary)]">{timeText || "--:--"}</span>
            {ethText ? (
              <span className="hidden sm:inline text-[var(--text-muted)]">· {ethText}</span>
            ) : null}
          </div>
        </div>

        {/* Right: Streak + XP + Settings */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-400/25 text-xs font-bold text-amber-300">
            <Flame size={13} className="text-amber-400" />
            <span>{currentStreak}</span>
          </div>

          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-xs font-bold text-cyan-300">
            <Zap size={13} className="text-cyan-400" />
            <span>{totalXp.toLocaleString()}</span>
          </div>

          <Link
            href="/settings"
            aria-label="Settings"
            className="md:hidden p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Settings size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
