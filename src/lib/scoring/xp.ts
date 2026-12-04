export function computeLevel(totalXp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(totalXp / 100)));
}

export function xpForCurrentLevel(level: number): number {
  return Math.pow(level, 2) * 100;
}

export function xpForNextLevel(level: number): number {
  return Math.pow(level + 1, 2) * 100;
}

export function levelProgress(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const level = computeLevel(totalXp);
  const currentLevelXp = xpForCurrentLevel(level);
  const nextLevelXp = xpForNextLevel(level);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const progressPercent = Math.min(100, Math.max(0, Math.round(((totalXp - currentLevelXp) / span) * 100)));
  return { level, currentLevelXp, nextLevelXp, progressPercent };
}
