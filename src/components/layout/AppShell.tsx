"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { FixedSidebar } from "./FixedSidebar";
import { FixedBottomNav } from "./FixedBottomNav";
import { TopStatusBar } from "./TopStatusBar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/login";

  const [stats, setStats] = useState({
    totalXp: 0,
    currentStreak: 0,
    displayName: "Mikiyas",
  });

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (isLogin) return;

    const loadStats = async () => {
      try {
        const res = await fetch("/api/profile/summary");
        if (res.ok) {
          const data = await res.json();
          setStats({
            totalXp: data.totalXp ?? 0,
            currentStreak: data.currentStreak ?? 0,
            displayName: data.displayName ?? "Mikiyas",
          });
        }
      } catch {}
    };

    void loadStats();
    const onStatsUpdate = () => void loadStats();
    window.addEventListener("forge:stats_updated", onStatsUpdate);
    return () => window.removeEventListener("forge:stats_updated", onStatsUpdate);
  }, [isLogin, pathname]);

  if (isLogin) {
    return <main className="min-h-dvh w-full">{children}</main>;
  }

  return (
    <div className="min-h-dvh bg-[var(--bg-base)] text-[var(--text-primary)]">
      <FixedSidebar
        totalXp={stats.totalXp}
        currentStreak={stats.currentStreak}
        displayName={stats.displayName}
      />

      <div className="md:pl-64 flex flex-col min-h-dvh">
        <TopStatusBar totalXp={stats.totalXp} currentStreak={stats.currentStreak} />
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-5 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      <FixedBottomNav />
    </div>
  );
}
