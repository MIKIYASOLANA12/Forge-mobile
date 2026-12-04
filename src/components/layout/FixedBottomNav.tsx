"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Dumbbell, Home, Utensils } from "lucide-react";
import { clsx } from "clsx";

const MOBILE_TABS = [
  { href: "/", label: "Today", icon: Home, match: ["/"] },
  { href: "/train", label: "Train", icon: Dumbbell, match: ["/train"] },
  { href: "/fuel", label: "Fuel", icon: Utensils, match: ["/fuel"] },
  {
    href: "/academics",
    label: "Pillars",
    icon: BookOpen,
    match: ["/faith", "/academics", "/growth", "/coding"],
  },
  { href: "/analytics", label: "Stats", icon: BarChart3, match: ["/analytics", "/settings"] },
];

export function FixedBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--bg-surface)]/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match.includes(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={clsx(
                "flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors",
                active ? "text-cyan-400" : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              )}
            >
              <div
                className={clsx(
                  "flex items-center justify-center w-10 h-7 rounded-full transition-colors",
                  active ? "bg-cyan-500/15" : "bg-transparent"
                )}
              >
                <Icon size={18} />
              </div>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
