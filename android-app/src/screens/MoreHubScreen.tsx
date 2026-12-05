import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, getConsistencyTileColor } from "../theme/colors";
import { apiRequest, computeTodayConsistency } from "../lib/forgeStore";
import { getAddisNowParts } from "../lib/ethiopianTime";
import type { ForgeAppState } from "../lib/types";

interface Props {
  state: ForgeAppState;
  initialSection?: "faith" | "fuel" | "coding" | "stats" | "settings";
  onUpdate: (next: ForgeAppState) => void;
}

export function MoreHubScreen({ state, initialSection = "fuel", onUpdate }: Props) {
  const [section, setSection] = useState<"faith" | "fuel" | "coding" | "stats" | "settings">(
    initialSection
  );
  const [slot, setSlot] = useState<"MORNING" | "MIDDAY" | "EVENING" | "SNACK">("MORNING");
  const [codingTitle, setCodingTitle] = useState("");
  const [serverInput, setServerInput] = useState(state.serverUrl);
  const [emailInput, setEmailInput] = useState("mikiyas@forge.local");
  const [passwordInput, setPasswordInput] = useState("ForgeInitialPass2026!");
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  const currentScripture = state.scriptures.find((s) => s.status === "queued") || state.scriptures[0];
  const calories = state.mealsToday.reduce((s, m) => s + m.calories, 0);
  const protein = state.mealsToday.reduce((s, m) => s + m.protein, 0);
  const todayScore = computeTodayConsistency(state);

  const advanceFaith = () => {
    onUpdate({
      ...state,
      totalXp: state.totalXp + 60,
      faithToday: { ...state.faithToday, scriptureDone: true, prayerDone: true },
      scriptures: state.scriptures.map((s) =>
        s.id === currentScripture?.id ? { ...s, status: "done" } : s
      ),
    });
  };

  const logPresetMeal = (presetId: string) => {
    const p = state.mealPresets.find((m) => m.id === presetId);
    if (!p) return;
    onUpdate({
      ...state,
      totalXp: state.totalXp + 15,
      mealsToday: [
        ...state.mealsToday,
        {
          id: `ml-${Date.now()}`,
          slot,
          title: p.name,
          calories: p.calories,
          protein: p.protein,
          carbs: p.carbs,
          fat: p.fat,
        },
      ],
    });
  };

  const toggleCodingBlock = (id: string) => {
    let xpDelta = 0;
    const next = state.codingBlocks.map((b) => {
      if (b.id !== id) return b;
      const completed = !b.completed;
      if (completed) xpDelta = 35;
      return { ...b, completed };
    });
    onUpdate({ ...state, totalXp: state.totalXp + xpDelta, codingBlocks: next });
  };

  const addCodingBlock = () => {
    if (!codingTitle.trim()) return;
    onUpdate({
      ...state,
      codingBlocks: [
        ...state.codingBlocks,
        {
          id: `cb-${Date.now()}`,
          projectName: state.techProjects[0]?.name || "General",
          title: codingTitle.trim(),
          minutes: 45,
          focusTime: "20:00",
          completed: false,
        },
      ],
    });
    setCodingTitle("");
  };

  const toggleMilestone = (projectId: string, milestoneId: string) => {
    let xpDelta = 0;
    const nextProjects = state.techProjects.map((p) => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        milestones: p.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          const completed = !m.completed;
          if (completed) xpDelta = 40;
          return { ...m, completed };
        }),
      };
    });
    onUpdate({ ...state, totalXp: state.totalXp + xpDelta, techProjects: nextProjects });
  };

  const connectServer = async () => {
    setAuthMsg(null);
    try {
      const res = await apiRequest(serverInput, null, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAuthMsg(data.error || "Connection failed");
        return;
      }
      onUpdate({
        ...state,
        serverUrl: serverInput,
        authToken: data.token,
        userName: data.user?.name || state.userName,
      });
      setAuthMsg("Connected to FORGE PC/Cloud Backend!");
    } catch {
      setAuthMsg("Could not reach server. Offline mode remains active.");
    }
  };

  // Build 35-day consistency tiles (5 weeks)
  const { cycleDateKey } = getAddisNowParts();
  const [y, m, d] = cycleDateKey.split("-").map(Number);
  const tiles = Array.from({ length: 35 }, (_, idx) => {
    const dt = new Date(Date.UTC(y, m - 1, d - (34 - idx)));
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
    const score = key === cycleDateKey ? todayScore : state.dailyScores[key] || 0;
    return { key, score };
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Sub-Hub Switcher */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
        {[
          { id: "fuel", label: "P4 · Fuel" },
          { id: "faith", label: "P1 · Faith" },
          { id: "coding", label: "P6 · Coding" },
          { id: "stats", label: "Stats" },
          { id: "settings", label: "Sync" },
        ].map((item) => {
          const active = section === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setSection(item.id as typeof section)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* P1 FAITH */}
      {section === "faith" ? (
        <View style={styles.card}>
          <Text style={styles.kicker}>PRIORITY 1 · FAITH &amp; SPIRITUAL GROWTH</Text>
          <Text style={styles.title}>{currentScripture?.reference || "All Caught Up"}</Text>
          <Text style={styles.sub}>{currentScripture?.prayerFocus}</Text>
          <TextInput
            style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
            multiline
            placeholder="Daily prayer & reflection..."
            placeholderTextColor={COLORS.textMuted}
            value={state.faithToday.reflection}
            onChangeText={(txt) =>
              onUpdate({ ...state, faithToday: { ...state.faithToday, reflection: txt } })
            }
          />
          <TouchableOpacity style={styles.goldBtn} onPress={advanceFaith}>
            <Text style={styles.goldBtnText}>Complete Reading &amp; Prayer (+60 XP)</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* P4 FUEL & HYDRATION */}
      {section === "fuel" ? (
        <>
          <View style={styles.card}>
            <Text style={styles.kicker}>PRIORITY 4 · FOOD &amp; HYDRATION</Text>
            <Text style={styles.title}>
              {calories} / {state.calorieTarget} kcal · {protein}g P
            </Text>
            <View style={styles.rowBetween}>
              <Text style={styles.sub}>
                Water: {state.hydrationMl} / {state.hydrationTargetMl} ml
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  style={styles.waterBtn}
                  onPress={() =>
                    onUpdate({ ...state, totalXp: state.totalXp + 5, hydrationMl: state.hydrationMl + 250 })
                  }
                >
                  <Text style={styles.waterBtnText}>+250ml</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.waterBtn}
                  onPress={() =>
                    onUpdate({ ...state, totalXp: state.totalXp + 10, hydrationMl: state.hydrationMl + 500 })
                  }
                >
                  <Text style={styles.waterBtnText}>+500ml</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.slotRow}>
            {(["MORNING", "MIDDAY", "EVENING", "SNACK"] as const).map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setSlot(s)}
                style={[styles.slotBtn, slot === s && styles.slotBtnActive]}
              >
                <Text style={styles.slotText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>1-Tap Staple Presets ({slot})</Text>
            {state.mealPresets
              .filter((p) => p.slot === slot)
              .map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={styles.presetRow}
                  onPress={() => logPresetMeal(p.id)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.presetTitle}>{p.name}</Text>
                    <Text style={styles.sub}>{p.itemsSummary}</Text>
                  </View>
                  <Text style={styles.goldValue}>{p.calories} kcal</Text>
                </TouchableOpacity>
              ))}
          </View>
        </>
      ) : null}

      {/* P6 CODING & TECH */}
      {section === "coding" ? (
        <>
          <View style={styles.card}>
            <Text style={styles.kicker}>PRIORITY 6 · CODING &amp; TECH</Text>
            <Text style={styles.title}>Focus Blocks</Text>
            {state.codingBlocks.map((b) => (
              <TouchableOpacity
                key={b.id}
                style={[styles.presetRow, b.completed && { borderColor: COLORS.cyan }]}
                onPress={() => toggleCodingBlock(b.id)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.presetTitle}>{b.title}</Text>
                  <Text style={styles.sub}>
                    {b.projectName} · {b.minutes}m @ {b.focusTime}
                  </Text>
                </View>
                <Ionicons
                  name={b.completed ? "checkmark-circle" : "ellipse-outline"}
                  size={22}
                  color={b.completed ? COLORS.cyanBright : COLORS.textMuted}
                />
              </TouchableOpacity>
            ))}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="New coding focus block..."
                placeholderTextColor={COLORS.textMuted}
                value={codingTitle}
                onChangeText={setCodingTitle}
              />
              <TouchableOpacity style={styles.waterBtn} onPress={addCodingBlock}>
                <Text style={styles.waterBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {state.techProjects.map((proj) => (
            <View key={proj.id} style={styles.card}>
              <Text style={styles.kicker}>{proj.stack}</Text>
              <Text style={styles.sectionTitle}>{proj.name}</Text>
              {proj.milestones.map((ms) => (
                <TouchableOpacity
                  key={ms.id}
                  style={styles.presetRow}
                  onPress={() => toggleMilestone(proj.id, ms.id)}
                >
                  <Text style={[styles.presetTitle, { flex: 1 }]}>{ms.title}</Text>
                  <Ionicons
                    name={ms.completed ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={ms.completed ? COLORS.goldBright : COLORS.textMuted}
                  />
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </>
      ) : null}

      {/* ANALYTICS (NAVY/BLUE/GOLD CONSISTENCY CALENDAR — ZERO GREEN) */}
      {section === "stats" ? (
        <View style={styles.card}>
          <Text style={styles.kicker}>ANALYTICS · ZERO-GREEN PALETTE</Text>
          <Text style={styles.title}>Consistency Calendar (35 Days)</Text>
          <Text style={styles.sub}>Today: {todayScore}% · {state.totalXp.toLocaleString()} XP</Text>
          <View style={styles.calGrid}>
            {tiles.map((t) => (
              <View
                key={t.key}
                style={[styles.calTile, { backgroundColor: getConsistencyTileColor(t.score) }]}
              />
            ))}
          </View>
          <View style={styles.legendRow}>
            <Text style={styles.legendText}>0%</Text>
            {[0, 20, 50, 75, 95].map((s) => (
              <View
                key={s}
                style={[styles.legendTile, { backgroundColor: getConsistencyTileColor(s) }]}
              />
            ))}
            <Text style={styles.legendText}>100% Gold</Text>
          </View>
        </View>
      ) : null}

      {/* SETTINGS / PC SERVER SYNC */}
      {section === "settings" ? (
        <View style={styles.card}>
          <Text style={styles.kicker}>PC / CLOUD BACKEND SYNC</Text>
          <Text style={styles.title}>Connect to FORGE Server</Text>
          <Text style={styles.sub}>
            Optional: Connect to your local Next.js server (e.g. http://10.0.2.2:3000) or Vercel URL for live Neon DB &amp; AI PDF parsing.
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Server URL"
            placeholderTextColor={COLORS.textMuted}
            value={serverInput}
            onChangeText={setServerInput}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={COLORS.textMuted}
            value={emailInput}
            onChangeText={setEmailInput}
          />
          <TextInput
            style={styles.input}
            secureTextEntry
            placeholder="Password"
            placeholderTextColor={COLORS.textMuted}
            value={passwordInput}
            onChangeText={setPasswordInput}
          />
          <TouchableOpacity style={styles.cyanBtn} onPress={() => void connectServer()}>
            <Text style={styles.cyanBtnText}>Connect &amp; Sign In</Text>
          </TouchableOpacity>
          {authMsg ? <Text style={styles.sub}>{authMsg}</Text> : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgBase },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  pillRow: { gap: 8 },
  pill: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pillActive: { backgroundColor: "rgba(6,182,212,0.16)", borderColor: COLORS.cyan },
  pillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "800" },
  pillTextActive: { color: COLORS.cyanBright },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  kicker: { color: COLORS.goldBright, fontSize: 10, fontWeight: "800", letterSpacing: 0.7 },
  title: { color: COLORS.textPrimary, fontSize: 19, fontWeight: "900" },
  sub: { color: COLORS.textSecondary, fontSize: 12 },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "800" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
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
  goldBtn: {
    backgroundColor: COLORS.gold,
    minHeight: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  goldBtnText: { color: "#1A1002", fontSize: 13, fontWeight: "900" },
  cyanBtn: {
    backgroundColor: COLORS.cyanBright,
    minHeight: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cyanBtnText: { color: "#04101F", fontSize: 13, fontWeight: "900" },
  waterBtn: {
    backgroundColor: "rgba(6,182,212,0.16)",
    borderWidth: 1,
    borderColor: COLORS.cyan,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  waterBtnText: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "800" },
  slotRow: { flexDirection: "row", gap: 6 },
  slotBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  slotBtnActive: { backgroundColor: "rgba(59,130,246,0.2)", borderColor: COLORS.blue },
  slotText: { color: COLORS.textPrimary, fontSize: 10, fontWeight: "800" },
  presetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  presetTitle: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "700" },
  goldValue: { color: COLORS.goldBright, fontSize: 12, fontWeight: "800" },
  calGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  calTile: { width: 28, height: 28, borderRadius: 6, borderWidth: 1, borderColor: COLORS.border },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  legendTile: { width: 14, height: 14, borderRadius: 3 },
  legendText: { color: COLORS.textMuted, fontSize: 10 },
});
