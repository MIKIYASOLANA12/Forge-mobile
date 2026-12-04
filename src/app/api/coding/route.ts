import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";
import { awardXp, recomputeDailyConsistency } from "@/lib/scoring/consistency";

export async function GET() {
  try {
    const dateKey = getCurrentAddisDateKey();
    const [projects, todaySessions, recentSessions] = await Promise.all([
      prisma.techProject.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          milestones: { orderBy: { order: "asc" } },
          sessions: { orderBy: { createdAt: "desc" }, take: 5 },
        },
      }),
      prisma.codingSession.findMany({
        where: { dateKey },
        include: { project: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.codingSession.findMany({
        where: { completed: true },
        include: { project: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    return NextResponse.json({
      dateKey,
      projects,
      todaySessions,
      recentSessions,
    });
  } catch (err) {
    console.error("Coding GET error:", err);
    return NextResponse.json({ error: "Failed to load Coding & Tech." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();

    if (body.action === "CREATE_PROJECT") {
      const name = String(body.name || "").trim();
      const stack = String(body.stack || "TypeScript").trim();
      if (!name) return NextResponse.json({ error: "Project name is required." }, { status: 400 });

      const project = await prisma.techProject.create({
        data: {
          name,
          stack,
          description: body.description ? String(body.description).trim() : null,
          repoUrl: body.repoUrl ? String(body.repoUrl).trim() : null,
        },
        include: { milestones: true },
      });
      return NextResponse.json({ project }, { status: 201 });
    }

    if (body.action === "ADD_MILESTONE") {
      const projectId = String(body.projectId || "");
      const title = String(body.title || "").trim();
      if (!projectId || !title) {
        return NextResponse.json({ error: "Project and milestone title are required." }, { status: 400 });
      }
      const last = await prisma.techMilestone.findFirst({
        where: { projectId },
        orderBy: { order: "desc" },
      });
      const milestone = await prisma.techMilestone.create({
        data: {
          projectId,
          title,
          order: (last?.order || 0) + 1,
        },
      });
      return NextResponse.json({ milestone }, { status: 201 });
    }

    if (body.action === "CREATE_SESSION") {
      const title = String(body.title || "").trim();
      const minutes = Math.max(10, Number(body.minutes) || 45);
      const completed = Boolean(body.completed);
      if (!title) return NextResponse.json({ error: "Session title is required." }, { status: 400 });

      const xpEarned = completed ? Math.max(20, Math.round(minutes * 0.8)) : 0;
      const session = await prisma.codingSession.create({
        data: {
          projectId: body.projectId ? String(body.projectId) : null,
          dateKey,
          title,
          minutes,
          focusBlockTime: body.focusBlockTime ? String(body.focusBlockTime).trim() : null,
          notes: body.notes ? String(body.notes).trim() : null,
          completed,
          xpEarned,
        },
        include: { project: true },
      });

      if (xpEarned > 0) {
        await awardXp(xpEarned, dateKey);
      }
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ session, consistency }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Coding POST error:", err);
    return NextResponse.json({ error: "Failed to save Coding item." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();

    if (body.action === "TOGGLE_MILESTONE") {
      const milestoneId = String(body.milestoneId || "");
      const existing = await prisma.techMilestone.findUnique({ where: { id: milestoneId } });
      if (!existing) return NextResponse.json({ error: "Milestone not found." }, { status: 404 });

      const completed = !existing.completed;
      const milestone = await prisma.techMilestone.update({
        where: { id: milestoneId },
        data: {
          completed,
          completedAt: completed ? new Date() : null,
        },
      });
      if (completed) {
        await awardXp(40, dateKey);
      }
      return NextResponse.json({ milestone });
    }

    if (body.action === "TOGGLE_SESSION") {
      const sessionId = String(body.sessionId || "");
      const existing = await prisma.codingSession.findUnique({ where: { id: sessionId } });
      if (!existing) return NextResponse.json({ error: "Session not found." }, { status: 404 });

      const completed = !existing.completed;
      const xpEarned =
        completed && existing.xpEarned === 0
          ? Math.max(20, Math.round(existing.minutes * 0.8))
          : existing.xpEarned;

      const session = await prisma.codingSession.update({
        where: { id: sessionId },
        data: { completed, xpEarned },
        include: { project: true },
      });

      if (completed && existing.xpEarned === 0) {
        await awardXp(xpEarned, dateKey);
      }
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ session, consistency });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Coding PATCH error:", err);
    return NextResponse.json({ error: "Failed to update Coding item." }, { status: 500 });
  }
}
