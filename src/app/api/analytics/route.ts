import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey, getLastNDateKeys } from "@/lib/time/addisTime";
import { recomputeDailyConsistency } from "@/lib/scoring/consistency";

export async function GET() {
  try {
    const todayKey = getCurrentAddisDateKey();
    await recomputeDailyConsistency(todayKey);

    const last91Keys = getLastNDateKeys(91, todayKey); // 13 weeks for GitHub-style calendar
    const [profile, rows] = await Promise.all([
      prisma.userProfile.upsert({
        where: { id: "singleton" },
        create: { id: "singleton" },
        update: {},
      }),
      prisma.dailyConsistency.findMany({
        where: { dateKey: { in: last91Keys } },
        orderBy: { dateKey: "asc" },
      }),
    ]);

    const rowMap = new Map(rows.map((r) => [r.dateKey, r]));
    const calendar = last91Keys.map((dateKey) => {
      const r = rowMap.get(dateKey);
      return {
        dateKey,
        score: r?.score ?? 0,
        faithScore: r?.faithScore ?? 0,
        academicsScore: r?.academicsScore ?? 0,
        trainingScore: r?.trainingScore ?? 0,
        nutritionScore: r?.nutritionScore ?? 0,
        growthScore: r?.growthScore ?? 0,
        codingScore: r?.codingScore ?? 0,
        xpEarned: r?.xpEarned ?? 0,
      };
    });

    const last14 = calendar.slice(-14);
    const activeDays = calendar.filter((d) => d.score > 0);
    const avgScore =
      activeDays.length > 0
        ? Math.round(activeDays.reduce((s, d) => s + d.score, 0) / activeDays.length)
        : 0;

    const avgPillar = (key: "faithScore" | "academicsScore" | "trainingScore" | "nutritionScore" | "growthScore" | "codingScore") =>
      last14.length > 0
        ? Math.round(last14.reduce((s, d) => s + d[key], 0) / last14.length)
        : 0;

    return NextResponse.json({
      profile,
      summary: {
        avgScore,
        activeDaysCount: activeDays.length,
        perfectDaysCount: calendar.filter((d) => d.score >= 90).length,
      },
      pillarAverages: [
        { pillar: "Faith", short: "P1", score: avgPillar("faithScore") },
        { pillar: "Academics", short: "P2", score: avgPillar("academicsScore") },
        { pillar: "Training", short: "P3", score: avgPillar("trainingScore") },
        { pillar: "Nutrition", short: "P4", score: avgPillar("nutritionScore") },
        { pillar: "Growth", short: "P5", score: avgPillar("growthScore") },
        { pillar: "Coding", short: "P6", score: avgPillar("codingScore") },
      ],
      calendar,
      trend14Days: last14,
    });
  } catch (err) {
    console.error("Analytics GET error:", err);
    return NextResponse.json({ error: "Failed to load Analytics." }, { status: 500 });
  }
}
