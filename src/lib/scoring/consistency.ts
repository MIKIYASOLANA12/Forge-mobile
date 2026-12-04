import prisma from "@/lib/db";
import { getCurrentAddisDateKey, shiftDateKey } from "@/lib/time/addisTime";
import { computeLevel } from "@/lib/scoring/xp";

/**
 * Priority-weighted daily consistency formula across all 6 life pillars:
 * - Priority 1 (Faith):     20%
 * - Priority 2 (Academics): 20%
 * - Priority 3 (Training):  20%
 * - Priority 4 (Nutrition): 15%
 * - Priority 5 (Growth):    15%
 * - Priority 6 (Coding):    10%
 */
export const PILLAR_WEIGHTS = {
  faith: 0.2,
  academics: 0.2,
  training: 0.2,
  nutrition: 0.15,
  growth: 0.15,
  coding: 0.1,
} as const;

export async function awardXp(amount: number, dateKey?: string): Promise<void> {
  if (amount <= 0) return;
  const activeKey = dateKey ?? getCurrentAddisDateKey();

  const profile = await prisma.userProfile.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      totalXp: amount,
      level: computeLevel(amount),
      currentStreak: 1,
      longestStreak: 1,
      lastActiveDateKey: activeKey,
    },
    update: {},
  });

  const nextTotalXp = profile.totalXp + amount;
  const nextLevel = computeLevel(nextTotalXp);

  let currentStreak = profile.currentStreak;
  let longestStreak = profile.longestStreak;

  if (profile.lastActiveDateKey !== activeKey) {
    const yesterdayKey = shiftDateKey(activeKey, -1);
    if (profile.lastActiveDateKey === yesterdayKey) {
      currentStreak += 1;
    } else if (!profile.lastActiveDateKey || profile.lastActiveDateKey < yesterdayKey) {
      currentStreak = 1;
    }
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  await prisma.userProfile.update({
    where: { id: "singleton" },
    data: {
      totalXp: nextTotalXp,
      level: nextLevel,
      currentStreak,
      longestStreak,
      lastActiveDateKey: activeKey,
    },
  });
}

export async function recomputeDailyConsistency(dateKey?: string) {
  const targetKey = dateKey ?? getCurrentAddisDateKey();

  const [
    profile,
    spiritual,
    studyBlocks,
    workoutLog,
    mealLogs,
    hydration,
    readingLogs,
    codingSessions,
  ] = await Promise.all([
    prisma.userProfile.findUnique({ where: { id: "singleton" } }),
    prisma.spiritualCheckIn.findUnique({ where: { dateKey: targetKey } }),
    prisma.academicStudyBlock.findMany({ where: { dateKey: targetKey } }),
    prisma.workoutSessionLog.findUnique({ where: { dateKey: targetKey } }),
    prisma.mealLog.findMany({ where: { dateKey: targetKey } }),
    prisma.hydrationLog.findUnique({ where: { dateKey: targetKey } }),
    prisma.readingLog.findMany({ where: { dateKey: targetKey } }),
    prisma.codingSession.findMany({ where: { dateKey: targetKey } }),
  ]);

  // 1. Faith (0-100)
  let faithScore = 0;
  if (spiritual) {
    if (spiritual.scriptureDone) faithScore += 50;
    if (spiritual.prayerDone) faithScore += 35;
    if (spiritual.reflectionText?.trim()) faithScore += 15;
  }

  // 2. Academics (0-100)
  let academicsScore = 0;
  if (studyBlocks.length > 0) {
    const completed = studyBlocks.filter((b) => b.completed).length;
    academicsScore = Math.round((completed / studyBlocks.length) * 100);
  }

  // 3. Training (0-100)
  let trainingScore = 0;
  if (workoutLog?.completed) {
    trainingScore = 100;
  } else if (workoutLog) {
    try {
      const done = JSON.parse(workoutLog.completedExercisesJson || "[]") as unknown[];
      if (done.length > 0) trainingScore = Math.min(80, done.length * 20);
    } catch {
      trainingScore = 0;
    }
  }

  // 4. Nutrition (0-100): 60% meals/calories + 40% hydration
  const totalCalories = mealLogs.reduce((sum, m) => sum + m.totalCalories, 0);
  const calorieTarget = profile?.calorieTarget || 2500;
  const mealProgress = Math.min(1, totalCalories / calorieTarget);
  const hydrationTarget = profile?.hydrationTargetMl || 3000;
  const hydrationProgress = Math.min(1, (hydration?.totalMl || 0) / hydrationTarget);
  const nutritionScore = Math.round((mealProgress * 0.6 + hydrationProgress * 0.4) * 100);

  // 5. Personal Growth (0-100): 20+ pages or 20+ mins = 100
  const pagesRead = readingLogs.reduce((sum, r) => sum + r.pagesRead, 0);
  const growthScore = Math.min(100, Math.round((pagesRead / 15) * 100));

  // 6. Coding & Tech (0-100): completed coding session or 45+ mins
  const codingMinutes = codingSessions
    .filter((c) => c.completed)
    .reduce((sum, c) => sum + c.minutes, 0);
  const codingScore = Math.min(100, Math.round((codingMinutes / 45) * 100));

  const overall = Math.round(
    faithScore * PILLAR_WEIGHTS.faith +
      academicsScore * PILLAR_WEIGHTS.academics +
      trainingScore * PILLAR_WEIGHTS.training +
      nutritionScore * PILLAR_WEIGHTS.nutrition +
      growthScore * PILLAR_WEIGHTS.growth +
      codingScore * PILLAR_WEIGHTS.coding
  );

  const xpEarned =
    (spiritual?.xpEarned || 0) +
    studyBlocks.reduce((s, b) => s + b.xpEarned, 0) +
    (workoutLog?.xpEarned || 0) +
    mealLogs.reduce((s, m) => s + m.xpEarned, 0) +
    readingLogs.reduce((s, r) => s + r.xpEarned, 0) +
    codingSessions.reduce((s, c) => s + c.xpEarned, 0);

  const snapshot = await prisma.dailyConsistency.upsert({
    where: { dateKey: targetKey },
    create: {
      dateKey: targetKey,
      score: overall,
      faithScore,
      academicsScore,
      trainingScore,
      nutritionScore,
      growthScore,
      codingScore,
      xpEarned,
      breakdownJson: JSON.stringify({
        pagesRead,
        codingMinutes,
        totalCalories,
        hydrationMl: hydration?.totalMl || 0,
      }),
    },
    update: {
      score: overall,
      faithScore,
      academicsScore,
      trainingScore,
      nutritionScore,
      growthScore,
      codingScore,
      xpEarned,
      breakdownJson: JSON.stringify({
        pagesRead,
        codingMinutes,
        totalCalories,
        hydrationMl: hydration?.totalMl || 0,
      }),
    },
  });

  return snapshot;
}
