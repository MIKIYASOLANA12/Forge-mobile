import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";
import { awardXp, recomputeDailyConsistency } from "@/lib/scoring/consistency";

export async function GET() {
  try {
    const dateKey = getCurrentAddisDateKey();
    const [currentPassage, upcoming, completed, todayCheckIn] = await Promise.all([
      prisma.scriptureItem.findFirst({
        where: { status: "queued" },
        orderBy: { order: "asc" },
      }),
      prisma.scriptureItem.findMany({
        where: { status: "queued" },
        orderBy: { order: "asc" },
        skip: 1,
        take: 6,
      }),
      prisma.scriptureItem.findMany({
        where: { status: "done" },
        orderBy: { readAt: "desc" },
        take: 8,
      }),
      prisma.spiritualCheckIn.findUnique({ where: { dateKey } }),
    ]);

    return NextResponse.json({
      dateKey,
      currentPassage,
      upcoming,
      completed,
      todayCheckIn,
    });
  } catch (err) {
    console.error("Faith GET error:", err);
    return NextResponse.json({ error: "Failed to load Faith pillar." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();

    if (body.action === "ADD_PASSAGE") {
      const reference = String(body.reference || "").trim();
      if (!reference) {
        return NextResponse.json({ error: "Reference is required." }, { status: 400 });
      }
      const last = await prisma.scriptureItem.findFirst({ orderBy: { order: "desc" } });
      const created = await prisma.scriptureItem.create({
        data: {
          order: (last?.order || 0) + 1,
          reference,
          theme: body.theme ? String(body.theme).trim() : null,
          prayerFocus: body.prayerFocus ? String(body.prayerFocus).trim() : null,
        },
      });
      return NextResponse.json({ passage: created }, { status: 201 });
    }

    const existing = await prisma.spiritualCheckIn.findUnique({ where: { dateKey } });

    const scriptureDone =
      typeof body.scriptureDone === "boolean"
        ? body.scriptureDone
        : existing?.scriptureDone ?? false;
    const prayerDone =
      typeof body.prayerDone === "boolean"
        ? body.prayerDone
        : existing?.prayerDone ?? false;
    const reflectionText =
      typeof body.reflectionText === "string"
        ? body.reflectionText
        : existing?.reflectionText ?? null;

    let xpDelta = 0;
    if (scriptureDone && !existing?.scriptureDone) xpDelta += 25;
    if (prayerDone && !existing?.prayerDone) xpDelta += 20;
    if (reflectionText?.trim() && !existing?.reflectionText?.trim()) xpDelta += 15;

    const checkIn = await prisma.spiritualCheckIn.upsert({
      where: { dateKey },
      create: {
        dateKey,
        scriptureDone,
        prayerDone,
        reflectionText,
        xpEarned: xpDelta,
      },
      update: {
        scriptureDone,
        prayerDone,
        reflectionText,
        xpEarned: (existing?.xpEarned || 0) + xpDelta,
      },
    });

    if (body.completePassageId) {
      await prisma.scriptureItem.update({
        where: { id: String(body.completePassageId) },
        data: {
          status: "done",
          readAt: new Date(),
          reflectionNote: reflectionText,
        },
      });
    }

    if (xpDelta > 0) {
      await awardXp(xpDelta, dateKey);
    }
    const consistency = await recomputeDailyConsistency(dateKey);

    return NextResponse.json({ checkIn, consistency, xpDelta });
  } catch (err) {
    console.error("Faith POST error:", err);
    return NextResponse.json({ error: "Failed to save spiritual check-in." }, { status: 500 });
  }
}
