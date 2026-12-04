import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";
import { awardXp, recomputeDailyConsistency } from "@/lib/scoring/consistency";

export async function GET() {
  try {
    const dateKey = getCurrentAddisDateKey();
    const [subjects, todayBlocks] = await Promise.all([
      prisma.academicSubject.findMany({
        orderBy: { priorityOrder: "asc" },
        include: {
          topics: { orderBy: { order: "asc" } },
        },
      }),
      prisma.academicStudyBlock.findMany({
        where: { dateKey },
        include: { subject: true, topic: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    return NextResponse.json({ dateKey, subjects, todayBlocks });
  } catch (err) {
    console.error("Academics GET error:", err);
    return NextResponse.json({ error: "Failed to load Academics." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();

    if (body.action === "CREATE_BLOCK") {
      const subjectId = String(body.subjectId || "");
      const title = String(body.title || "").trim();
      const plannedMinutes = Math.max(10, Number(body.plannedMinutes) || 45);
      if (!subjectId || !title) {
        return NextResponse.json({ error: "Subject and title are required." }, { status: 400 });
      }
      const block = await prisma.academicStudyBlock.create({
        data: {
          subjectId,
          topicId: body.topicId ? String(body.topicId) : null,
          dateKey,
          title,
          plannedMinutes,
          startTime: body.startTime ? String(body.startTime) : null,
        },
        include: { subject: true, topic: true },
      });
      await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ block }, { status: 201 });
    }

    if (body.action === "CREATE_TOPIC") {
      const subjectId = String(body.subjectId || "");
      const unitTitle = String(body.unitTitle || "General").trim();
      const title = String(body.title || "").trim();
      if (!subjectId || !title) {
        return NextResponse.json({ error: "Subject and topic title are required." }, { status: 400 });
      }
      const last = await prisma.academicTopic.findFirst({
        where: { subjectId },
        orderBy: { order: "desc" },
      });
      const topic = await prisma.academicTopic.create({
        data: {
          subjectId,
          unitTitle,
          title,
          order: (last?.order || 0) + 1,
        },
      });
      return NextResponse.json({ topic }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Academics POST error:", err);
    return NextResponse.json({ error: "Failed to save Academics update." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();

    if (body.action === "TOGGLE_BLOCK") {
      const blockId = String(body.blockId || "");
      const existing = await prisma.academicStudyBlock.findUnique({ where: { id: blockId } });
      if (!existing) {
        return NextResponse.json({ error: "Study block not found." }, { status: 404 });
      }

      const nextCompleted = !existing.completed;
      const xpEarned = nextCompleted && existing.xpEarned === 0 ? 35 : existing.xpEarned;

      const updated = await prisma.academicStudyBlock.update({
        where: { id: blockId },
        data: {
          completed: nextCompleted,
          completedMinutes: nextCompleted ? existing.plannedMinutes : 0,
          xpEarned,
        },
        include: { subject: true, topic: true },
      });

      if (nextCompleted && existing.xpEarned === 0) {
        await awardXp(35, dateKey);
        if (existing.topicId) {
          await prisma.academicTopic.update({
            where: { id: existing.topicId },
            data: {
              minutesLogged: { increment: existing.plannedMinutes },
              status: "IN_PROGRESS",
              lastStudiedAt: new Date(),
            },
          });
        }
      }

      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ block: updated, consistency });
    }

    if (body.action === "UPDATE_TOPIC") {
      const topicId = String(body.topicId || "");
      const updated = await prisma.academicTopic.update({
        where: { id: topicId },
        data: {
          status: body.status ? String(body.status) : undefined,
          confidence:
            typeof body.confidence === "number"
              ? Math.min(5, Math.max(1, body.confidence))
              : undefined,
          lastStudiedAt: new Date(),
        },
      });
      return NextResponse.json({ topic: updated });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Academics PATCH error:", err);
    return NextResponse.json({ error: "Failed to update Academics." }, { status: 500 });
  }
}
