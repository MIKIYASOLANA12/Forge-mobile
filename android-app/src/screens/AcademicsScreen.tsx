import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../theme/colors";
import { getAddisNowParts } from "../lib/ethiopianTime";
import type { AcademicTopic, ForgeAppState } from "../lib/types";

interface Props {
  state: ForgeAppState;
  onUpdate: (next: ForgeAppState) => void;
}

export function AcademicsScreen({ state, onUpdate }: Props) {
  const [selectedSubjectKey, setSelectedSubjectKey] = useState(
    state.subjects[0]?.key || "MATHEMATICS"
  );
  const [newTitle, setNewTitle] = useState("");
  const [newMinutes, setNewMinutes] = useState("45");
  const time = getAddisNowParts();

  const activeSubject =
    state.subjects.find((s) => s.key === selectedSubjectKey) || state.subjects[0];

  const toggleBlock = (blockId: string) => {
    let xpDelta = 0;
    const nextBlocks = state.studyBlocks.map((b) => {
      if (b.id !== blockId) return b;
      const completed = !b.completed;
      if (completed) xpDelta = 35;
      return { ...b, completed };
    });
    onUpdate({
      ...state,
      totalXp: state.totalXp + xpDelta,
      studyBlocks: nextBlocks,
    });
  };

  const addStudyBlock = () => {
    if (!newTitle.trim() || !activeSubject) return;
    const block = {
      id: `sb-${Date.now()}`,
      subjectKey: activeSubject.key,
      subjectName: activeSubject.name,
      title: newTitle.trim(),
      plannedMinutes: Math.max(15, Number(newMinutes) || 45),
      completed: false,
    };
    onUpdate({
      ...state,
      studyBlocks: [...state.studyBlocks, block],
    });
    setNewTitle("");
  };

  const cycleTopicStatus = (topic: AcademicTopic) => {
    const nextStatus: AcademicTopic["status"] =
      topic.status === "NOT_STARTED"
        ? "IN_PROGRESS"
        : topic.status === "IN_PROGRESS"
          ? "MASTERED"
          : "NOT_STARTED";

    onUpdate({
      ...state,
      subjects: state.subjects.map((s) =>
        s.key !== activeSubject?.key
          ? s
          : {
              ...s,
              topics: s.topics.map((t) => (t.id === topic.id ? { ...t, status: nextStatus } : t)),
            }
      ),
    });
  };

  const setTopicConfidence = (topicId: string, confidence: number) => {
    onUpdate({
      ...state,
      subjects: state.subjects.map((s) =>
        s.key !== activeSubject?.key
          ? s
          : {
              ...s,
              topics: s.topics.map((t) => (t.id === topicId ? { ...t, confidence } : t)),
            }
      ),
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Exam Countdown Banner */}
      <View style={styles.examBanner}>
        <View>
          <Text style={styles.bannerTag}>PRIORITY 2 · ENTRANCE EXAM COUNTDOWN</Text>
          <Text style={styles.bannerTitle}>{time.examDaysRemaining} Days to June 21, 2027</Text>
          <Text style={styles.bannerSub}>Sene 14, 2019 E.C. · Grade 12 Core Subjects</Text>
        </View>
        <Ionicons name="school" size={26} color={COLORS.goldBright} />
      </View>

      {/* Simplified Study Blocks */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Today&apos;s Study Blocks</Text>
          <Text style={styles.counterText}>
            {state.studyBlocks.filter((b) => b.completed).length}/{state.studyBlocks.length} Done
          </Text>
        </View>

        {state.studyBlocks.map((block) => (
          <TouchableOpacity
            key={block.id}
            style={[styles.blockItem, block.completed && styles.blockItemDone]}
            onPress={() => toggleBlock(block.id)}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.blockTitle}>{block.title}</Text>
              <Text style={styles.blockMeta}>
                {block.subjectName} · {block.plannedMinutes} min
              </Text>
            </View>
            <View style={[styles.checkCircle, block.completed && styles.checkCircleDone]}>
              {block.completed ? <Ionicons name="checkmark" size={14} color="#04101F" /> : null}
            </View>
          </TouchableOpacity>
        ))}

        <View style={styles.addRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder={`Add ${activeSubject?.name} block...`}
            placeholderTextColor={COLORS.textMuted}
            value={newTitle}
            onChangeText={setNewTitle}
          />
          <TextInput
            style={[styles.input, { width: 64, textAlign: "center" }]}
            keyboardType="numeric"
            value={newMinutes}
            onChangeText={setNewMinutes}
          />
          <TouchableOpacity style={styles.addBtn} onPress={addStudyBlock}>
            <Ionicons name="add" size={20} color="#04101F" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 6 Subject Selector Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
        {state.subjects.map((subj) => {
          const active = subj.key === activeSubject?.key;
          const mastered = subj.topics.filter((t) => t.status === "MASTERED").length;
          return (
            <TouchableOpacity
              key={subj.id}
              onPress={() => setSelectedSubjectKey(subj.key)}
              style={[styles.subjPill, active && styles.subjPillActive]}
            >
              <Text style={[styles.subjPillText, active && styles.subjPillTextActive]}>
                {subj.name}
              </Text>
              <Text style={styles.subjPillMeta}>
                {mastered}/{subj.topics.length} mastered
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Topics List */}
      {activeSubject ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{activeSubject.name} Roadmap</Text>
          {activeSubject.topics.map((topic) => (
            <View key={topic.id} style={styles.topicCard}>
              <Text style={styles.topicUnit}>{topic.unitTitle}</Text>
              <Text style={styles.topicTitle}>{topic.title}</Text>
              <View style={[styles.rowBetween, { marginTop: 10 }]}>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => setTopicConfidence(topic.id, star)}
                      style={{ padding: 2 }}
                    >
                      <Ionicons
                        name={star <= topic.confidence ? "star" : "star-outline"}
                        size={16}
                        color={star <= topic.confidence ? COLORS.goldBright : COLORS.textMuted}
                      />
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() => cycleTopicStatus(topic)}
                  style={[
                    styles.statusChip,
                    topic.status === "MASTERED"
                      ? styles.statusMastered
                      : topic.status === "IN_PROGRESS"
                        ? styles.statusProgress
                        : styles.statusIdle,
                  ]}
                >
                  <Text style={styles.statusChipText}>{topic.status.replace("_", " ")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgBase },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  examBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0B1730",
    borderWidth: 1,
    borderColor: "rgba(59,130,246,0.45)",
    borderRadius: 16,
    padding: 16,
  },
  bannerTag: { color: COLORS.sky, fontSize: 10, fontWeight: "800", letterSpacing: 0.7 },
  bannerTitle: { color: COLORS.textPrimary, fontSize: 20, fontWeight: "900", marginTop: 4 },
  bannerSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "800" },
  counterText: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "800" },
  blockItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
  },
  blockItemDone: {
    backgroundColor: "rgba(6, 182, 212, 0.12)",
    borderColor: "rgba(34, 211, 238, 0.4)",
  },
  blockTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700" },
  blockMeta: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },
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
  addRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  input: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.cyanBright,
    alignItems: "center",
    justifyContent: "center",
  },
  pillRow: { gap: 8, paddingVertical: 2 },
  subjPill: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  subjPillActive: {
    backgroundColor: "rgba(59,130,246,0.18)",
    borderColor: COLORS.blue,
  },
  subjPillText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: "800" },
  subjPillTextActive: { color: COLORS.textPrimary },
  subjPillMeta: { color: COLORS.textMuted, fontSize: 10, marginTop: 2 },
  topicCard: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
  },
  topicUnit: { color: COLORS.cyanBright, fontSize: 10, fontWeight: "800" },
  topicTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700", marginTop: 2 },
  starsRow: { flexDirection: "row", gap: 4 },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusMastered: { backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold },
  statusProgress: { backgroundColor: "rgba(6,182,212,0.16)", borderColor: COLORS.cyan },
  statusIdle: { backgroundColor: COLORS.bgSurface, borderColor: COLORS.border },
  statusChipText: { color: COLORS.textPrimary, fontSize: 10, fontWeight: "800" },
});
