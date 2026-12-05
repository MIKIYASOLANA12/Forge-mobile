import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../theme/colors";
import { DAY_NAMES, DAY_SHORT_NAMES, getAddisNowParts } from "../lib/ethiopianTime";
import type { ForgeAppState } from "../lib/types";

interface Props {
  state: ForgeAppState;
  onUpdate: (next: ForgeAppState) => void;
}

export function TrainScreen({ state, onUpdate }: Props) {
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const time = getAddisNowParts();

  const plan =
    state.workoutSplit.find((d) => d.dayOfWeek === state.assignedDayOfWeek) ||
    state.workoutSplit[0];
  const isRescheduled = state.assignedDayOfWeek !== time.dayOfWeek;

  const toggleExercise = (exerciseId: string) => {
    const exists = state.completedExerciseIds.includes(exerciseId);
    const nextIds = exists
      ? state.completedExerciseIds.filter((id) => id !== exerciseId)
      : [...state.completedExerciseIds, exerciseId];
    const allDone = plan.exercises.every((e) => nextIds.includes(e.id));

    onUpdate({
      ...state,
      totalXp: allDone && !state.workoutCompletedToday ? state.totalXp + 50 : state.totalXp,
      completedExerciseIds: nextIds,
      workoutCompletedToday: allDone,
    });
  };

  const toggleCompleteSession = () => {
    const nextDone = !state.workoutCompletedToday;
    onUpdate({
      ...state,
      totalXp: nextDone && !state.workoutCompletedToday ? state.totalXp + 50 : state.totalXp,
      workoutCompletedToday: nextDone,
      completedExerciseIds: nextDone ? plan.exercises.map((e) => e.id) : [],
    });
  };

  const rescheduleDay = (dayOfWeek: number) => {
    onUpdate({
      ...state,
      assignedDayOfWeek: dayOfWeek,
      completedExerciseIds: [],
      workoutCompletedToday: false,
    });
    setRescheduleOpen(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>PRIORITY 3 · SPORTS &amp; TRAINING</Text>
          <Text style={styles.title}>Today&apos;s Workout</Text>
        </View>
        <TouchableOpacity style={styles.rescheduleBtn} onPress={() => setRescheduleOpen(true)}>
          <Ionicons name="calendar" size={16} color={COLORS.goldBright} />
          <Text style={styles.rescheduleText}>Reschedule</Text>
        </TouchableOpacity>
      </View>

      {/* Hero Workout Card */}
      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <View style={styles.locationBadge}>
            <Ionicons name="location" size={12} color={COLORS.cyanBright} />
            <Text style={styles.locationText}>{plan.location}</Text>
          </View>
          {isRescheduled ? (
            <View style={styles.reschedBadge}>
              <Text style={styles.reschedBadgeText}>
                Swapped from {DAY_NAMES[time.dayOfWeek]}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.planTitle}>{plan.title}</Text>
        <Text style={styles.planSub}>{plan.targetBodyParts}</Text>

        <TouchableOpacity
          style={[
            styles.completeBtn,
            state.workoutCompletedToday ? styles.completeBtnDone : styles.completeBtnActive,
          ]}
          onPress={toggleCompleteSession}
        >
          <Ionicons
            name="checkmark-circle"
            size={18}
            color={state.workoutCompletedToday ? COLORS.cyanBright : "#04101F"}
          />
          <Text
            style={state.workoutCompletedToday ? styles.completeTextDone : styles.completeTextActive}
          >
            {state.workoutCompletedToday ? "Session Completed" : "1-Tap Complete Session (+50 XP)"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Exercises */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Exercises</Text>
        {plan.exercises.map((ex) => {
          const checked = state.completedExerciseIds.includes(ex.id);
          return (
            <TouchableOpacity
              key={ex.id}
              style={[styles.exCard, checked && styles.exCardDone]}
              onPress={() => toggleExercise(ex.id)}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.exName}>{ex.name}</Text>
                <Text style={styles.exPrescription}>
                  {ex.targetSets} sets × {ex.targetReps} · {ex.equipment}
                </Text>
                <Text style={styles.exCue}>{ex.cue}</Text>
              </View>
              <View style={[styles.checkCircle, checked && styles.checkCircleDone]}>
                {checked ? <Ionicons name="checkmark" size={14} color="#04101F" /> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Quick Weekly Split Strip */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Quick Day Switcher</Text>
        <View style={styles.splitGrid}>
          {state.workoutSplit.map((d) => {
            const active = d.dayOfWeek === state.assignedDayOfWeek;
            return (
              <TouchableOpacity
                key={d.dayOfWeek}
                onPress={() => rescheduleDay(d.dayOfWeek)}
                style={[styles.dayTile, active && styles.dayTileActive]}
              >
                <Text style={[styles.dayShort, active && { color: COLORS.cyanBright }]}>
                  {DAY_SHORT_NAMES[d.dayOfWeek]}
                </Text>
                <Text style={styles.dayLoc}>{d.location}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Easy Reschedule Modal */}
      <Modal visible={rescheduleOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.headerRow}>
              <Text style={styles.modalTitle}>Reschedule Today&apos;s Workout</Text>
              <TouchableOpacity onPress={() => setRescheduleOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              Pick which day&apos;s routine you want to perform today:
            </Text>
            <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 8 }}>
              {state.workoutSplit.map((day) => {
                const selected = day.dayOfWeek === state.assignedDayOfWeek;
                return (
                  <TouchableOpacity
                    key={day.dayOfWeek}
                    onPress={() => rescheduleDay(day.dayOfWeek)}
                    style={[styles.modalOption, selected && styles.modalOptionActive]}
                  >
                    <View style={styles.headerRow}>
                      <Text style={styles.modalDay}>{DAY_NAMES[day.dayOfWeek]}</Text>
                      <Text style={styles.modalLoc}>{day.location}</Text>
                    </View>
                    <Text style={styles.modalDayTitle}>{day.title}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgBase },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kicker: { color: COLORS.cyanBright, fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  title: { color: COLORS.textPrimary, fontSize: 22, fontWeight: "900", marginTop: 2 },
  rescheduleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.4)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  rescheduleText: { color: COLORS.goldBright, fontSize: 12, fontWeight: "800" },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  badgeRow: { flexDirection: "row", gap: 8 },
  locationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(6,182,212,0.15)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  locationText: { color: COLORS.cyanBright, fontSize: 11, fontWeight: "800" },
  reschedBadge: {
    backgroundColor: COLORS.goldSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  reschedBadgeText: { color: COLORS.goldBright, fontSize: 11, fontWeight: "800" },
  planTitle: { color: COLORS.textPrimary, fontSize: 20, fontWeight: "900" },
  planSub: { color: COLORS.textSecondary, fontSize: 12 },
  completeBtn: {
    minHeight: 46,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  completeBtnActive: { backgroundColor: COLORS.cyanBright },
  completeBtnDone: {
    backgroundColor: "rgba(6,182,212,0.15)",
    borderWidth: 1,
    borderColor: COLORS.cyan,
  },
  completeTextActive: { color: "#04101F", fontSize: 13, fontWeight: "900" },
  completeTextDone: { color: COLORS.cyanBright, fontSize: 13, fontWeight: "900" },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "800" },
  exCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
  },
  exCardDone: {
    backgroundColor: "rgba(6,182,212,0.12)",
    borderColor: "rgba(34,211,238,0.4)",
  },
  exName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "800" },
  exPrescription: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "700", marginTop: 2 },
  exCue: { color: COLORS.textSecondary, fontSize: 11, marginTop: 3 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleDone: { backgroundColor: COLORS.cyanBright, borderColor: COLORS.cyanBright },
  splitGrid: { flexDirection: "row", gap: 6 },
  dayTile: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dayTileActive: {
    backgroundColor: "rgba(6,182,212,0.16)",
    borderColor: COLORS.cyan,
  },
  dayShort: { color: COLORS.textPrimary, fontSize: 11, fontWeight: "800" },
  dayLoc: { color: COLORS.textMuted, fontSize: 9, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: COLORS.bgSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderColor: COLORS.borderActive,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 17, fontWeight: "900" },
  modalSub: { color: COLORS.textSecondary, fontSize: 12 },
  modalOption: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
  },
  modalOptionActive: { borderColor: COLORS.cyan, backgroundColor: "rgba(6,182,212,0.14)" },
  modalDay: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "800" },
  modalLoc: { color: COLORS.goldBright, fontSize: 10, fontWeight: "800" },
  modalDayTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700", marginTop: 3 },
});
