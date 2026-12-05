import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAddisNowParts } from "./ethiopianTime";
import { createInitialForgeState } from "./seedData";
import type { ForgeAppState } from "./types";

const STORAGE_KEY = "forge_mobile_android_state_v1";

export function computeTodayConsistency(state: ForgeAppState): number {
  let faith = 0;
  if (state.faithToday.scriptureDone) faith += 50;
  if (state.faithToday.prayerDone) faith += 35;
  if (state.faithToday.reflection.trim()) faith += 15;

  const totalBlocks = state.studyBlocks.length;
  const doneBlocks = state.studyBlocks.filter((b) => b.completed).length;
  const academics = totalBlocks > 0 ? Math.round((doneBlocks / totalBlocks) * 100) : 0;

  const activeDay = state.workoutSplit.find((d) => d.dayOfWeek === state.assignedDayOfWeek);
  const totalExercises = activeDay?.exercises.length || 1;
  const training = state.workoutCompletedToday
    ? 100
    : Math.min(85, Math.round((state.completedExerciseIds.length / totalExercises) * 85));

  const calories = state.mealsToday.reduce((s, m) => s + m.calories, 0);
  const nutrition = Math.round(
    (Math.min(1, calories / Math.max(1, state.calorieTarget)) * 0.6 +
      Math.min(1, state.hydrationMl / Math.max(1, state.hydrationTargetMl)) * 0.4) *
      100
  );

  const activeBook = state.books.find((b) => b.status === "reading") || state.books[0];
  const growth = activeBook && activeBook.currentPage > 0 ? Math.min(100, 60 + state.takeaways.length * 10) : 20;

  const codingDone = state.codingBlocks.filter((c) => c.completed).length;
  const coding =
    state.codingBlocks.length > 0 ? Math.round((codingDone / state.codingBlocks.length) * 100) : 0;

  return Math.round(
    faith * 0.2 +
      academics * 0.2 +
      training * 0.2 +
      nutrition * 0.15 +
      growth * 0.15 +
      coding * 0.1
  );
}

export async function loadForgeState(): Promise<ForgeAppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialForgeState();
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as ForgeAppState;
    return parsed;
  } catch {
    return createInitialForgeState();
  }
}

export async function saveForgeState(state: ForgeAppState): Promise<ForgeAppState> {
  const { cycleDateKey } = getAddisNowParts();
  const score = computeTodayConsistency(state);
  const next: ForgeAppState = {
    ...state,
    dailyScores: {
      ...state.dailyScores,
      [cycleDateKey]: score,
    },
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function apiRequest(
  serverUrl: string,
  authToken: string | null,
  path: string,
  init?: RequestInit
) {
  const base = serverUrl.replace(/\/+$/, "");
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string>),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}
