import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const profile = await prisma.userProfile.upsert({
      where: { id: "singleton" },
      create: { id: "singleton" },
      update: {},
    });
    return NextResponse.json({ profile });
  } catch (err) {
    console.error("Settings GET error:", err);
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const profile = await prisma.userProfile.upsert({
      where: { id: "singleton" },
      create: { id: "singleton" },
      update: {
        displayName: body.displayName ? String(body.displayName).trim() : undefined,
        wakeTime: body.wakeTime ? String(body.wakeTime) : undefined,
        sleepTime: body.sleepTime ? String(body.sleepTime) : undefined,
        examDate: body.examDate ? new Date(body.examDate) : undefined,
        calorieTarget: body.calorieTarget ? Number(body.calorieTarget) : undefined,
        proteinTarget: body.proteinTarget ? Number(body.proteinTarget) : undefined,
        carbTarget: body.carbTarget ? Number(body.carbTarget) : undefined,
        fatTarget: body.fatTarget ? Number(body.fatTarget) : undefined,
        hydrationTargetMl: body.hydrationTargetMl ? Number(body.hydrationTargetMl) : undefined,
      },
    });
    return NextResponse.json({ profile });
  } catch (err) {
    console.error("Settings PATCH error:", err);
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
