import prisma from "@/lib/db";
import { getCurrentAddisDateKey } from "./addisTime";
import { TARGET_EXAM_ETHIOPIAN, TARGET_EXAM_GREGORIAN } from "./ethiopianCalendar";

export interface CountdownCard {
  id: "entrance_exam" | "body_transformation";
  title: string;
  badge: string;
  daysRemaining: number;
  progressPercent: number;
  targetDateFormatted: string;
  statusText: string;
  subText: string;
}

export const BODY_TRANSFORMATION_START_KEY = "2026-08-31";
export const BODY_TRANSFORMATION_END_KEY = "2027-03-10";

function daysBetweenKeys(fromKey: string, toKey: string): number {
  const [fY, fM, fD] = fromKey.split("-").map(Number);
  const [tY, tM, tD] = toKey.split("-").map(Number);
  const fUtc = Date.UTC(fY, fM - 1, fD);
  const tUtc = Date.UTC(tY, tM - 1, tD);
  return Math.round((tUtc - fUtc) / (1000 * 60 * 60 * 24));
}

export async function getDashboardCountdowns(): Promise<CountdownCard[]> {
  const todayKey = getCurrentAddisDateKey();
  const [profile, completedWorkoutsCount] = await Promise.all([
    prisma.userProfile.findUnique({ where: { id: "singleton" } }).catch(() => null),
    prisma.workoutSessionLog.count({ where: { completed: true } }).catch(() => 0),
  ]);

  const examKey = profile?.examDate
    ? new Date(profile.examDate).toISOString().slice(0, 10)
    : TARGET_EXAM_GREGORIAN;
  const examDays = Math.max(0, daysBetweenKeys(todayKey, examKey));
  const examProgress = Math.min(100, Math.max(0, Math.round(((300 - examDays) / 300) * 100)));

  const entranceExamCard: CountdownCard = {
    id: "entrance_exam",
    title: "Grade 12 Entrance Exam",
    badge: examDays === 0 ? "EXAM DAY" : "NATIONAL EXAM",
    daysRemaining: examDays,
    progressPercent: examProgress,
    targetDateFormatted: `June 21, 2027 (${TARGET_EXAM_ETHIOPIAN})`,
    statusText: examDays === 0 ? "EXAM DAY" : `${examDays} DAYS LEFT`,
    subText: `Target: ${examKey} · ${TARGET_EXAM_ETHIOPIAN}`,
  };

  const totalChallengeDays = daysBetweenKeys(
    BODY_TRANSFORMATION_START_KEY,
    BODY_TRANSFORMATION_END_KEY
  );
  const btElapsed = Math.max(0, daysBetweenKeys(BODY_TRANSFORMATION_START_KEY, todayKey));
  const btRemaining = Math.max(0, daysBetweenKeys(todayKey, BODY_TRANSFORMATION_END_KEY));
  const btProgress = Math.min(100, Math.max(0, Math.round((btElapsed / totalChallengeDays) * 100)));

  const bodyCard: CountdownCard = {
    id: "body_transformation",
    title: "Physique Transformation",
    badge: btRemaining === 0 ? "COMPLETED" : "PHYSIQUE GOAL",
    daysRemaining: btRemaining,
    progressPercent: btRemaining === 0 ? 100 : btProgress,
    targetDateFormatted: "March 10, 2027",
    statusText: btRemaining === 0 ? "Goal Reached" : `${btRemaining} DAYS LEFT`,
    subText: `Target: March 10, 2027 · ${completedWorkoutsCount} workouts completed`,
  };

  return [entranceExamCard, bodyCard];
}
