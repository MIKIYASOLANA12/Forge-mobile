"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { LEARN_HUB_PILLARS } from "@/lib/navigation";

export function LearnHubSwitcher() {
  const pathname = usePathname();

  return (
    <div className="md:hidden mb-5 -mx-1 px-1 overflow-x-auto">
      <div className="inline-flex gap-2 min-w-full">
        {LEARN_HUB_PILLARS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex-1 text-center whitespace-nowrap px-3 py-2 rounded-xl text-xs font-bold border transition-all",
                active
                  ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-300"
                  : "bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-secondary)]"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
