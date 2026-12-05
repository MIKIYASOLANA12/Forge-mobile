export const COLORS = {
  // Deep Navy Surfaces (Zero Green)
  bgBase: "#060A13",
  bgSurface: "#0D1526",
  bgElevated: "#15213B",
  bgOverlay: "#1E2E52",

  // Electric Blue & Cyan Primary Accents
  blue: "#3B82F6",
  blueDeep: "#1D4ED8",
  cyan: "#06B6D4",
  cyanBright: "#22D3EE",
  sky: "#38BDF8",
  indigo: "#6366F1",

  // Gold & Amber Highlights (Streaks, Countdowns, Milestones)
  gold: "#F59E0B",
  goldBright: "#FBBF24",
  goldSoft: "rgba(245, 158, 11, 0.16)",

  // Status & Text
  danger: "#F43F5E",
  textPrimary: "#F1F5F9",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  border: "rgba(148, 163, 184, 0.16)",
  borderActive: "rgba(56, 189, 248, 0.42)",
} as const;

export function getConsistencyTileColor(score: number): string {
  if (score >= 90) return COLORS.gold;
  if (score >= 70) return COLORS.cyan;
  if (score >= 40) return COLORS.blue;
  if (score > 0) return "#1E3A8A";
  return COLORS.bgElevated;
}
