import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { DAY_NAMES, getCurrentAddisDateKey, getDayOfWeekForDateKey } from "@/lib/time/addisTime";
import { awardXp, recomputeDailyConsistency } from "@/lib/scoring/consistency";

export async function GET() {
  try {
    const dateKey = getCurrentAddisDateKey();
    const calendarDow = getDayOfWeekForDateKey(dateKey);

    const [override, allDays, sessionLog, recentLogs] = await Promise.all([
      prisma.workoutScheduleOverride.findUnique({ where: { dateKey } }),
      prisma.workoutDayPlan.findMany({
        orderBy: { dayOfWeek: "asc" },
        include: { exercises: { orderBy: { order: "asc" } } },
      }),
      prisma.workoutSessionLog.findUnique({ where: { dateKey } }),
      prisma.workoutSessionLog.findMany({
        where: { completed: true },
        orderBy: { dateKey: "desc" },
        take: 14,
      }),
    ]);

    const assignedDow = override ? override.assignedDayOfWeek : calendarDow;
    const todayPlan = allDays.find((d) => d.dayOfWeek === assignedDow) || allDays[0] || null;

    let completedExerciseIds: string[] = [];
    if (sessionLog?.completedExercisesJson) {
      try {
        completedExerciseIds = JSON.parse(sessionLog.completedExercisesJson);
      } catch {}
    }

    return NextResponse.json({
      dateKey,
      calendarDayName: DAY_NAMES[calendarDow],
      assignedDayOfWeek: assignedDow,
      isRescheduled: Boolean(override && override.assignedDayOfWeek !== calendarDow),
      overrideNote: override?.note || null,
      todayPlan,
      weeklySplit: allDays,
      sessionLog,
      completedExerciseIds,
      recentLogs,
    });
  } catch (err) {
    console.error("Train GET error:", err);
    return NextResponse.json({ error: "Failed to load Training." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();
    const calendarDow = getDayOfWeekForDateKey(dateKey);

    const override = await prisma.workoutScheduleOverride.findUnique({ where: { dateKey } });
    const assignedDow = override ? override.assignedDayOfWeek : calendarDow;
    const plan = await prisma.workoutDayPlan.findUnique({
      where: { dayOfWeek: assignedDow },
      include: { exercises: { orderBy: { order: "asc" } } },
    });

    if (!plan) {
      return NextResponse.json({ error: "No workout plan found for today." }, { status: 404 });
    }

    const existing = await prisma.workoutSessionLog.findUnique({ where: { dateKey } });
    let completedIds: string[] = [];
    if (existing?.completedExercisesJson) {
      try {
        completedIds = JSON.parse(existing.completedExercisesJson);
      } catch {}
    }

    if (body.action === "TOGGLE_EXERCISE") {
      const exerciseId = String(body.exerciseId || "");
      const has = completedIds.includes(exerciseId);
      completedIds = has
        ? completedIds.filter((id) => id !== exerciseId)
        : [...completedIds, exerciseId];

      const allDone =
        plan.exercises.length > 0 &&
        plan.exercises.every((ex) => completedIds.includes(ex.id));

      const xpEarned = allDone && (!existing || existing.xpEarned === 0) ? 50 : existing?.xpEarned || 0;

      const updated = await prisma.workoutSessionLog.upsert({
        where: { dateKey },
        create: {
          dateKey,
          workoutDayId: plan.id,
          dayTitle: plan.title,
          location: plan.location,
          completed: allDone,
          durationMinutes: allDone ? 40 : completedIds.length * 8,
          completedExercisesJson: JSON.stringify(completedIds),
          xpEarned,
          completedAt: allDone ? new Date() : null,
        },
        update: {
          workoutDayId: plan.id,
          dayTitle: plan.title,
          location: plan.location,
          completed: allDone,
          durationMinutes: allDone ? 40 : completedIds.length * 8,
          completedExercisesJson: JSON.stringify(completedIds),
          xpEarned,
          completedAt: allDone ? new Date() : null,
        },
      });

      if (allDone && (!existing || existing.xpEarned === 0)) {
        await awardXp(50, dateKey);
      }
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ sessionLog: updated, completedExerciseIds: completedIds, consistency });
    }

    if (body.action === "COMPLETE_SESSION") {
      const allIds = plan.exercises.map((e) => e.id);
      const shouldComplete = typeof body.completed === "boolean" ? body.completed : !existing?.completed;
      const xpEarned = shouldComplete && (!existing || existing.xpEarned === 0) ? 50 : existing?.xpEarned || 0;

      const updated = await prisma.workoutSessionLog.upsert({
        where: { dateKey },
        create: {
          dateKey,
          workoutDayId: plan.id,
          dayTitle: plan.title,
          location: plan.location,
          completed: shouldComplete,
          durationMinutes: Number(body.durationMinutes) || (plan.isRecovery ? 25 : 40),
          notes: body.notes ? String(body.notes) : null,
          completedExercisesJson: JSON.stringify(shouldComplete ? allIds : []),
          xpEarned,
          completedAt: shouldComplete ? new Date() : null,
        },
        update: {
          workoutDayId: plan.id,
          dayTitle: plan.title,
          location: plan.location,
          completed: shouldComplete,
          durationMinutes: Number(body.durationMinutes) || (plan.isRecovery ? 25 : 40),
          notes: body.notes !== undefined ? String(body.notes) : existing?.notes,
          completedExercisesJson: JSON.stringify(shouldComplete ? allIds : []),
          xpEarned,
          completedAt: shouldComplete ? new Date() : null,
        },
      });

      if (shouldComplete && (!existing || existing.xpEarned === 0)) {
        await awardXp(50, dateKey);
      }
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({
        sessionLog: updated,
        completedExerciseIds: shouldComplete ? allIds : [],
        consistency,
      });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Train POST error:", err);
    return NextResponse.json({ error: "Failed to log workout." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();
    const assignedDayOfWeek = Number(body.assignedDayOfWeek);

    if (Number.isNaN(assignedDayOfWeek) || assignedDayOfWeek < 0 || assignedDayOfWeek > 6) {
      return NextResponse.json({ error: "Valid dayOfWeek (0-6) is required." }, { status: 400 });
    }

    const plan = await prisma.workoutDayPlan.findUnique({
      where: { dayOfWeek: assignedDayOfWeek },
      include: { exercises: { orderBy: { order: "asc" } } },
    });
    if (!plan) {
      return NextResponse.json({ error: "Target workout day not found." }, { status: 404 });
    }

    const override = await prisma.workoutScheduleOverride.upsert({
      where: { dateKey },
      create: {
        dateKey,
        assignedDayOfWeek,
        note: body.note ? String(body.note) : `Rescheduled to ${DAY_NAMES[assignedDayOfWeek]} split`,
      },
      update: {
        assignedDayOfWeek,
        note: body.note ? String(body.note) : `Rescheduled to ${DAY_NAMES[assignedDayOfWeek]} split`,
      },
    });

    // Reset incomplete session log pointer to the newly assigned plan
    const existingLog = await prisma.workoutSessionLog.findUnique({ where: { dateKey } });
    if (existingLog && !existingLog.completed) {
      await prisma.workoutSessionLog.update({
        where: { dateKey },
        data: {
          workoutDayId: plan.id,
          dayTitle: plan.title,
          location: plan.location,
          completedExercisesJson: "[]",
        },
      });
    }

    return NextResponse.json({ override, todayPlan: plan });
  } catch (err) {
    console.error("Train PATCH error:", err);
    return NextResponse.json({ error: "Failed to reschedule workout." }, { status: 500 });
  }
}
