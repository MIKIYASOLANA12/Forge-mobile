import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";
import { awardXp, recomputeDailyConsistency } from "@/lib/scoring/consistency";

export async function GET() {
  try {
    const dateKey = getCurrentAddisDateKey();
    const [profile, meals, hydration, presets] = await Promise.all([
      prisma.userProfile.upsert({
        where: { id: "singleton" },
        create: { id: "singleton" },
        update: {},
      }),
      prisma.mealLog.findMany({
        where: { dateKey },
        orderBy: { eatenAt: "asc" },
      }),
      prisma.hydrationLog.findUnique({ where: { dateKey } }),
      prisma.mealPreset.findMany({ orderBy: [{ slot: "asc" }, { name: "asc" }] }),
    ]);

    return NextResponse.json({
      dateKey,
      targets: {
        calories: profile.calorieTarget,
        protein: profile.proteinTarget,
        carbs: profile.carbTarget,
        fat: profile.fatTarget,
        hydrationMl: profile.hydrationTargetMl,
      },
      meals,
      hydration: hydration || {
        dateKey,
        totalMl: 0,
        targetMl: profile.hydrationTargetMl,
        checkInsCount: 0,
      },
      presets,
    });
  } catch (err) {
    console.error("Fuel GET error:", err);
    return NextResponse.json({ error: "Failed to load Nutrition." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();

    if (body.action === "HYDRATE") {
      const deltaMl = Number(body.deltaMl) || 250;
      const profile = await prisma.userProfile.findUnique({ where: { id: "singleton" } });
      const targetMl = profile?.hydrationTargetMl || 3000;

      const existing = await prisma.hydrationLog.findUnique({ where: { dateKey } });
      const nextMl = Math.max(0, (existing?.totalMl || 0) + deltaMl);

      const hydration = await prisma.hydrationLog.upsert({
        where: { dateKey },
        create: {
          dateKey,
          totalMl: nextMl,
          targetMl,
          checkInsCount: deltaMl > 0 ? 1 : 0,
        },
        update: {
          totalMl: nextMl,
          targetMl,
          checkInsCount: deltaMl > 0 ? { increment: 1 } : undefined,
        },
      });

      if (deltaMl > 0) {
        await awardXp(5, dateKey);
      }
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ hydration, consistency });
    }

    if (body.action === "LOG_PRESET") {
      const preset = await prisma.mealPreset.findUnique({
        where: { id: String(body.presetId || "") },
      });
      if (!preset) {
        return NextResponse.json({ error: "Preset not found." }, { status: 404 });
      }
      const slot = body.slot ? String(body.slot) : preset.slot;
      const meal = await prisma.mealLog.create({
        data: {
          dateKey,
          slot,
          title: preset.name,
          totalCalories: preset.calories,
          totalProtein: preset.protein,
          totalCarbs: preset.carbs,
          totalFat: preset.fat,
          itemsJson: JSON.stringify([{ name: preset.itemsSummary }]),
          xpEarned: 15,
        },
      });
      await awardXp(15, dateKey);
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ meal, consistency }, { status: 201 });
    }

    if (body.action === "LOG_CUSTOM") {
      const title = String(body.title || "").trim();
      const slot = String(body.slot || "MORNING");
      const totalCalories = Math.max(0, Number(body.calories) || 0);
      const totalProtein = Math.max(0, Number(body.protein) || 0);
      const totalCarbs = Math.max(0, Number(body.carbs) || 0);
      const totalFat = Math.max(0, Number(body.fat) || 0);

      if (!title || totalCalories <= 0) {
        return NextResponse.json({ error: "Meal name and calories are required." }, { status: 400 });
      }

      const meal = await prisma.mealLog.create({
        data: {
          dateKey,
          slot,
          title,
          totalCalories,
          totalProtein,
          totalCarbs,
          totalFat,
          itemsJson: JSON.stringify([{ name: title }]),
          xpEarned: 15,
        },
      });

      if (body.saveAsPreset) {
        await prisma.mealPreset.create({
          data: {
            name: title,
            slot,
            calories: totalCalories,
            protein: totalProtein,
            carbs: totalCarbs,
            fat: totalFat,
            itemsSummary: title,
          },
        });
      }

      await awardXp(15, dateKey);
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ meal, consistency }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Fuel POST error:", err);
    return NextResponse.json({ error: "Failed to log nutrition." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Meal id required." }, { status: 400 });
    await prisma.mealLog.delete({ where: { id } });
    const consistency = await recomputeDailyConsistency(getCurrentAddisDateKey());
    return NextResponse.json({ ok: true, consistency });
  } catch (err) {
    console.error("Fuel DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete meal." }, { status: 500 });
  }
}
