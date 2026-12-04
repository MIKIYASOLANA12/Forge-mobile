"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookMarked,
  Code2,
  Dumbbell,
  Flame,
  GraduationCap,
  HeartHandshake,
  Home,
  Settings,
  Utensils,
  Zap,
} from "lucide-react";
import { clsx } from "clsx";
import { DESKTOP_NAV_ITEMS, type PillarNavItem } from "@/lib/navigation";
import { levelProgress } from "@/lib/scoring/xp";

const ICONS: Record<PillarNavItem["iconKey"], React.ComponentType<{ size?: number; className?: string }>> = {
  today: Home,
  faith: HeartHandshake,
  academics: GraduationCap,
  train: Dumbbell,
  fuel: Utensils,
  growth: BookMarked,
  coding: Code2,
  analytics: BarChart3,
  settings: Settings,
};

interface FixedSidebarProps {
  totalXp: number;
  currentStreak: number;
  displayName: string;
}

export function FixedSidebar({ totalXp, currentStreak, displayName }: FixedSidebarProps) {
  const pathname = usePathname();
  const xpInfo = levelProgress(totalXp);

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 md:left-0 bg-[var(--bg-surface)] border-r border-[var(--border)] z-30">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.3)]">
            <span className="text-sm font-black text-slate-950">F</span>
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-[var(--text-primary)]">
              FORGE
            </div>
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              {displayName}&apos;s Life OS
            </div>
          </div>
        </div>
      </div>

      {/* Streak & Level Pill */}
      <div className="px-4 py-4 border-b border-[var(--border)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--gold-bright)]">
            <Flame size={15} className="fill-amber-400/20 text-[var(--gold-bright)]" />
            <span>{currentStreak}d Streak</span>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-[var(--accent-sky)]">
            <Zap size={14} />
            <span>Lvl {xpInfo.level}</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-[var(--text-muted)] mb-1.5">
            <span>{totalXp.toLocaleString()} XP</span>
            <span>{xpInfo.nextLevelXp.toLocaleString()} XP</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-300"
              style={{ width: `${xpInfo.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Ordered Navigation */}
      <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-1">
        {DESKTOP_NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.iconKey];
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all",
                active
                  ? "bg-cyan-500/15 text-cyan-300 border border-cyan-400/30"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] border border-transparent"
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  size={17}
                  className={active ? "text-cyan-400 shrink-0" : "text-[var(--text-muted)] shrink-0"}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.priority ? (
                <span
                  className={clsx(
                    "text-[10px] font-bold px-1.5 py-0.5 rounded-md",
                    active
                      ? "bg-cyan-400/20 text-cyan-200"
                      : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                  )}
                >
                  P{item.priority}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
