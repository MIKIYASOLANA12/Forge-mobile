import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../theme/colors";
import { getAddisNowParts } from "../lib/ethiopianTime";
import { computeTodayConsistency } from "../lib/forgeStore";
import type { ForgeAppState } from "../lib/types";

interface Props {
  state: ForgeAppState;
  onUpdate: (next: ForgeAppState) => void;
  onNavigateTab: (tab: "Today" | "Study" | "Train" | "Books" | "More", moreSection?: "faith" | "fuel" | "coding" | "stats" | "settings") => void;
}

export function TodayScreen({ state, onUpdate, onNavigateTab }: Props) {
  const time = getAddisNowParts();
  const score = computeTodayConsistency(state);
  const activeDay = state.workoutSplit.find((d) => d.dayOfWeek === state.assignedDayOfWeek);
  const currentScripture = state.scriptures.find((s) => s.status === "queued") || state.scriptures[0];
  const studyDone = state.studyBlocks.filter((b) => b.completed).length;
  const calories = state.mealsToday.reduce((s, m) => s + m.calories, 0);
  const activeBook = state.books.find((b) => b.status === "reading") || state.books[0];

  const completeFaithQuick = () => {
    if (state.faithToday.scriptureDone && state.faithToday.prayerDone) return;
    onUpdate({
      ...state,
      totalXp: state.totalXp + 45,
      faithToday: { ...state.faithToday, scriptureDone: true, prayerDone: true },
    });
  };

  const toggleWorkoutQuick = () => {
    const nextDone = !state.workoutCompletedToday;
    const allIds = activeDay?.exercises.map((e) => e.id) || [];
    onUpdate({
      ...state,
      totalXp: nextDone ? state.totalXp + 50 : state.totalXp,
      workoutCompletedToday: nextDone,
      completedExerciseIds: nextDone ? allIds : [],
    });
  };

  const hydrateQuick = () => {
    onUpdate({
      ...state,
      totalXp: state.totalXp + 5,
      hydrationMl: state.hydrationMl + 250,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Ethiopian Time & Goal Year Strip */}
      <View style={styles.timeStrip}>
        <View style={styles.rowCenter}>
          <Ionicons name="time-outline" size={14} color={COLORS.cyanBright} />
          <Text style={styles.timeText}>
            {time.formatted12h} · {time.ethiopianTimeText}
          </Text>
        </View>
        <Text style={styles.ethDate}>{time.ethiopianDateText}</Text>
      </View>

      {/* High-Visibility Exam & Physique Countdowns */}
      <View style={styles.countdownRow}>
        <View style={[styles.countdownCard, styles.examCard]}>
          <View style={styles.rowBetween}>
            <Text style={styles.countdownTagBlue}>GRADE 12 EXAM</Text>
            <Ionicons name="school" size={16} color={COLORS.sky} />
          </View>
          <Text style={styles.countdownBig}>{time.examDaysRemaining}</Text>
          <Text style={styles.countdownLabel}>DAYS LEFT</Text>
          <Text style={styles.countdownSub}>June 21, 2027 · Sene 14, 2019 E.C.</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFillBlue, { width: `${time.examProgressPercent}%` }]} />
          </View>
        </View>

        <View style={[styles.countdownCard, styles.physiqueCard]}>
          <View style={styles.rowBetween}>
            <Text style={styles.countdownTagGold}>PHYSIQUE</Text>
            <Ionicons name="flame" size={16} color={COLORS.goldBright} />
          </View>
          <Text style={styles.countdownBig}>{time.btRemainingDays}</Text>
          <Text style={styles.countdownLabel}>DAYS LEFT</Text>
          <Text style={styles.countdownSub}>Target: March 10, 2027</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFillGold, { width: `${time.btProgressPercent}%` }]} />
          </View>
        </View>
      </View>

      {/* Daily Consistency Progress */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.sectionLabel}>TODAY&apos;S EXECUTION</Text>
            <Text style={styles.greeting}>Hey {state.userName}</Text>
          </View>
          <View style={styles.scorePill}>
            <Ionicons name="flash" size={15} color={COLORS.goldBright} />
            <Text style={styles.scoreText}>{score}%</Text>
          </View>
        </View>

        <View style={[styles.progressTrack, { height: 10, marginTop: 12 }]}>
          <View
            style={[
              styles.progressFillCyan,
              { width: `${Math.min(100, Math.max(4, score))}%` },
            ]}
          />
        </View>
        <Text style={styles.mutedCaption}>
          {time.dayName} · {state.currentStreak}d streak · {state.totalXp.toLocaleString()} XP
        </Text>
      </View>

      {/* Priority 1: Faith */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.pTagGold}>PRIORITY 1 · FAITH</Text>
          <TouchableOpacity onPress={() => onNavigateTab("More", "faith")}>
            <Text style={styles.linkText}>Open</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.cardTitle}>
          {currentScripture ? currentScripture.reference : "Daily Scripture & Prayer"}
        </Text>
        <Text style={styles.cardSub}>{currentScripture?.theme}</Text>
        <TouchableOpacity
          style={[
            styles.primaryBtn,
            state.faithToday.scriptureDone && state.faithToday.prayerDone
              ? styles.doneBtn
              : styles.goldBtn,
          ]}
          onPress={completeFaithQuick}
        >
          <Ionicons
            name="checkmark-circle"
            size={17}
            color={
              state.faithToday.scriptureDone && state.faithToday.prayerDone
                ? COLORS.cyanBright
                : "#1A1002"
            }
          />
          <Text
            style={
              state.faithToday.scriptureDone && state.faithToday.prayerDone
                ? styles.doneBtnText
                : styles.goldBtnText
            }
          >
            {state.faithToday.scriptureDone && state.faithToday.prayerDone
              ? "Completed Today"
              : "1-Tap Read & Pray"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Priority 2: Simplified Study Blocks */}
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => onNavigateTab("Study")}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.pTagBlue}>PRIORITY 2 · GRADE 12 STUDY</Text>
          <Text style={styles.countBadge}>
            {studyDone}/{state.studyBlocks.length} Blocks
          </Text>
        </View>
        <Text style={styles.cardTitle}>
          {state.studyBlocks.find((b) => !b.completed)?.title || "All study blocks completed!"}
        </Text>
        <Text style={styles.cardSub}>Tap to manage simplified study blocks &amp; 6 core subjects</Text>
      </TouchableOpacity>

      {/* Priority 3: Training & Easy Rescheduling */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.pTagCyan}>PRIORITY 3 · TRAINING ({activeDay?.location})</Text>
          <TouchableOpacity onPress={() => onNavigateTab("Train")}>
            <Text style={styles.linkText}>Reschedule</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.cardTitle}>{activeDay?.title}</Text>
        <Text style={styles.cardSub}>{activeDay?.targetBodyParts}</Text>
        <TouchableOpacity
          style={[styles.primaryBtn, state.workoutCompletedToday ? styles.doneBtn : styles.cyanBtn]}
          onPress={toggleWorkoutQuick}
        >
          <Ionicons
            name="barbell"
            size={17}
            color={state.workoutCompletedToday ? COLORS.cyanBright : "#04101F"}
          />
          <Text style={state.workoutCompletedToday ? styles.doneBtnText : styles.cyanBtnText}>
            {state.workoutCompletedToday ? "Workout Complete (+50 XP)" : "1-Tap Complete Workout"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Priority 4, 5, 6 Quick Cards */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.pTagBlue}>PRIORITY 4 · FUEL &amp; HYDRATION</Text>
          <TouchableOpacity onPress={() => onNavigateTab("More", "fuel")}>
            <Text style={styles.linkText}>Log Meal</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.cardTitle}>
          {calories} / {state.calorieTarget} kcal · {state.hydrationMl}ml water
        </Text>
        <TouchableOpacity style={[styles.primaryBtn, styles.elevatedBtn]} onPress={hydrateQuick}>
          <Ionicons name="water" size={16} color={COLORS.cyanBright} />
          <Text style={styles.doneBtnText}>+250ml Water Check-in</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => onNavigateTab("Books")}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.pTagIndigo}>PRIORITY 5 · BOOKS &amp; AI COMPANION</Text>
          <Text style={styles.countBadge}>{activeBook?.category || "Psychology"}</Text>
        </View>
        <Text style={styles.cardTitle}>{activeBook?.title || "Open Book Library"}</Text>
        <Text style={styles.cardSub}>
          {activeBook
            ? `Page ${activeBook.currentPage}/${activeBook.totalPages} · PDF Parse, Quiz & AI Study`
            : "Business · Psychology · Communication"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => onNavigateTab("More", "coding")}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.pTagCyan}>PRIORITY 6 · CODING &amp; TECH</Text>
          <Text style={styles.countBadge}>
            {state.codingBlocks.filter((c) => c.completed).length}/{state.codingBlocks.length}
          </Text>
        </View>
        <Text style={styles.cardTitle}>
          {state.codingBlocks[0]?.title || "Schedule Coding Block"}
        </Text>
        <Text style={styles.cardSub}>Active projects, milestones &amp; focus blocks</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgBase },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  timeStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  timeText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: "700" },
  ethDate: { color: COLORS.goldBright, fontSize: 11, fontWeight: "700" },
  countdownRow: { flexDirection: "row", gap: 10 },
  countdownCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  examCard: {
    backgroundColor: "#0B1730",
    borderColor: "rgba(59, 130, 246, 0.45)",
  },
  physiqueCard: {
    backgroundColor: "#171421",
    borderColor: "rgba(245, 158, 11, 0.4)",
  },
  countdownTagBlue: { color: COLORS.sky, fontSize: 10, fontWeight: "800", letterSpacing: 0.7 },
  countdownTagGold: { color: COLORS.goldBright, fontSize: 10, fontWeight: "800", letterSpacing: 0.7 },
  countdownBig: { color: COLORS.textPrimary, fontSize: 32, fontWeight: "900", marginTop: 6 },
  countdownLabel: { color: COLORS.textSecondary, fontSize: 10, fontWeight: "800", letterSpacing: 0.9 },
  countdownSub: { color: COLORS.textMuted, fontSize: 10, marginTop: 4, marginBottom: 8 },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.bgBase,
    overflow: "hidden",
  },
  progressFillBlue: { height: "100%", backgroundColor: COLORS.blue, borderRadius: 999 },
  progressFillGold: { height: "100%", backgroundColor: COLORS.gold, borderRadius: 999 },
  progressFillCyan: { height: "100%", backgroundColor: COLORS.cyan, borderRadius: 999 },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  sectionLabel: { color: COLORS.cyan, fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  greeting: { color: COLORS.textPrimary, fontSize: 22, fontWeight: "800", marginTop: 2 },
  scorePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.35)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  scoreText: { color: COLORS.goldBright, fontSize: 16, fontWeight: "900" },
  mutedCaption: { color: COLORS.textMuted, fontSize: 11, marginTop: 6 },
  pTagGold: { color: COLORS.goldBright, fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  pTagBlue: { color: COLORS.sky, fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  pTagCyan: { color: COLORS.cyanBright, fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  pTagIndigo: { color: "#A5B4FC", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  linkText: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "700" },
  countBadge: { color: COLORS.textSecondary, fontSize: 11, fontWeight: "700" },
  cardTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "800" },
  cardSub: { color: COLORS.textSecondary, fontSize: 12 },
  primaryBtn: {
    marginTop: 6,
    minHeight: 44,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  goldBtn: { backgroundColor: COLORS.gold },
  goldBtnText: { color: "#1A1002", fontSize: 13, fontWeight: "800" },
  cyanBtn: { backgroundColor: COLORS.cyanBright },
  cyanBtnText: { color: "#04101F", fontSize: 13, fontWeight: "800" },
  doneBtn: {
    backgroundColor: "rgba(6, 182, 212, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.35)",
  },
  elevatedBtn: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  doneBtnText: { color: COLORS.cyanBright, fontSize: 13, fontWeight: "800" },
});
