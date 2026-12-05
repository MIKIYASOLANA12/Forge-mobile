import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey, getDayOfWeekForDateKey, DAY_NAMES } from "@/lib/time/addisTime";
import { getGoalYearStatus } from "@/lib/time/ethiopianCalendar";
import { getDashboardCountdowns } from "@/lib/time/countdowns";
import { recomputeDailyConsistency } from "@/lib/scoring/consistency";

export async function GET() {
  try {
    const dateKey = getCurrentAddisDateKey();
    const calendarDow = getDayOfWeekForDateKey(dateKey);

    const [
      profile,
      currentScripture,
      spiritualCheckIn,
      subjects,
      todayStudyBlocks,
      override,
      workoutLog,
      mealLogs,
      hydration,
      activeBook,
      todayReadingLogs,
      todayCodingSessions,
      activeProjects,
      consistency,
      countdowns,
    ] = await Promise.all([
      prisma.userProfile.upsert({
        where: { id: "singleton" },
        create: { id: "singleton" },
        update: {},
      }),
      prisma.scriptureItem.findFirst({
        where: { status: "queued" },
        orderBy: { order: "asc" },
      }),
      prisma.spiritualCheckIn.findUnique({ where: { dateKey } }),
      prisma.academicSubject.findMany({
        orderBy: { priorityOrder: "asc" },
        include: { topics: { orderBy: { order: "asc" } } },
      }),
      prisma.academicStudyBlock.findMany({
        where: { dateKey },
        include: { subject: true, topic: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.workoutScheduleOverride.findUnique({ where: { dateKey } }),
      prisma.workoutSessionLog.findUnique({ where: { dateKey } }),
      prisma.mealLog.findMany({ where: { dateKey } }),
      prisma.hydrationLog.findUnique({ where: { dateKey } }),
      prisma.book.findFirst({
        where: { status: "reading" },
        orderBy: { createdAt: "asc" },
      }),
      prisma.readingLog.findMany({ where: { dateKey } }),
      prisma.codingSession.findMany({
        where: { dateKey },
        include: { project: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.techProject.findMany({
        where: { status: "ACTIVE" },
        include: { milestones: { orderBy: { order: "asc" } } },
      }),
      recomputeDailyConsistency(dateKey),
      getDashboardCountdowns(),
    ]);

    const assignedDow = override ? override.assignedDayOfWeek : calendarDow;
    const workoutPlan = await prisma.workoutDayPlan.findUnique({
      where: { dayOfWeek: assignedDow },
      include: { exercises: { orderBy: { order: "asc" } } },
    });

    const caloriesToday = mealLogs.reduce((s, m) => s + m.totalCalories, 0);
    const proteinToday = Math.round(mealLogs.reduce((s, m) => s + m.totalProtein, 0));
    const pagesReadToday = todayReadingLogs.reduce((s, r) => s + r.pagesRead, 0);
    const completedStudyBlocks = todayStudyBlocks.filter((b) => b.completed).length;
    const completedCoding = todayCodingSessions.filter((c) => c.completed).length;

    const goalYear = getGoalYearStatus();
    const examDaysLeft = countdowns.find((c) => c.id === "entrance_exam")?.daysRemaining ?? goalYear.examDaysRemaining;

    return NextResponse.json({
      dateKey,
      dayName: DAY_NAMES[calendarDow],
      examDaysLeft,
      goalYear,
      countdowns,
      profile,
      consistency,
      pillars: {
        faith: {
          currentScripture,
          checkIn: spiritualCheckIn,
          done: Boolean(spiritualCheckIn?.scriptureDone && spiritualCheckIn?.prayerDone),
        },
        academics: {
          subjectsCount: subjects.length,
          todayBlocks: todayStudyBlocks,
          completedCount: completedStudyBlocks,
          totalCount: todayStudyBlocks.length,
        },
        training: {
          workoutPlan,
          rescheduledFrom: override ? DAY_NAMES[calendarDow] : null,
          sessionLog: workoutLog,
          done: Boolean(workoutLog?.completed),
        },
        nutrition: {
          caloriesToday,
          calorieTarget: profile.calorieTarget,
          proteinToday,
          proteinTarget: profile.proteinTarget,
          mealsCount: mealLogs.length,
          hydrationMl: hydration?.totalMl || 0,
          hydrationTargetMl: profile.hydrationTargetMl,
        },
        growth: {
          activeBook,
          pagesReadToday,
        },
        coding: {
          todaySessions: todayCodingSessions,
          completedCount: completedCoding,
          totalCount: todayCodingSessions.length,
          activeProjectsCount: activeProjects.length,
        },
      },
    });
  } catch (err) {
    console.error("Today API error:", err);
    return NextResponse.json({ error: "Failed to load Today summary." }, { status: 500 });
  }
}
