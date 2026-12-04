import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const profile = await prisma.userProfile.upsert({
      where: { id: "singleton" },
      create: { id: "singleton" },
      update: {},
    });
    return NextResponse.json(profile);
  } catch {
    return NextResponse.json({
      displayName: "Mikiyas",
      totalXp: 0,
      level: 1,
      currentStreak: 0,
      longestStreak: 0,
    });
  }
}
