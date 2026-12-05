import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "./src/theme/colors";
import { loadForgeState, saveForgeState } from "./src/lib/forgeStore";
import type { ForgeAppState } from "./src/lib/types";
import { TodayScreen } from "./src/screens/TodayScreen";
import { AcademicsScreen } from "./src/screens/AcademicsScreen";
import { TrainScreen } from "./src/screens/TrainScreen";
import { GrowthScreen } from "./src/screens/GrowthScreen";
import { MoreHubScreen } from "./src/screens/MoreHubScreen";

type TabId = "Today" | "Study" | "Train" | "Books" | "More";
type MoreSection = "faith" | "fuel" | "coding" | "stats" | "settings";

export default function App() {
  const [state, setState] = useState<ForgeAppState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("Today");
  const [moreSection, setMoreSection] = useState<MoreSection>("fuel");

  useEffect(() => {
    void loadForgeState().then(setState);
  }, []);

  const handleUpdate = (next: ForgeAppState) => {
    setState(next);
    void saveForgeState(next);
  };

  const handleNavigateTab = (tab: TabId, section?: MoreSection) => {
    if (section) setMoreSection(section);
    setActiveTab(tab);
  };

  if (!state) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.loadingScreen}>
          <StatusBar style="light" />
          <ActivityIndicator size="large" color={COLORS.cyanBright} />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <StatusBar style="light" />

        {/* Fixed Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>F</Text>
            </View>
            <Text style={styles.brandName}>FORGE</Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.streakPill}>
              <Ionicons name="flame" size={14} color={COLORS.goldBright} />
              <Text style={styles.streakText}>{state.currentStreak}d</Text>
            </View>
            <View style={styles.xpPill}>
              <Ionicons name="flash" size={14} color={COLORS.cyanBright} />
              <Text style={styles.xpText}>{state.totalXp.toLocaleString()}</Text>
            </View>
          </View>
        </View>

        {/* Active Screen */}
        <View style={{ flex: 1 }}>
          {activeTab === "Today" ? (
            <TodayScreen state={state} onUpdate={handleUpdate} onNavigateTab={handleNavigateTab} />
          ) : null}
          {activeTab === "Study" ? <AcademicsScreen state={state} onUpdate={handleUpdate} /> : null}
          {activeTab === "Train" ? <TrainScreen state={state} onUpdate={handleUpdate} /> : null}
          {activeTab === "Books" ? <GrowthScreen state={state} onUpdate={handleUpdate} /> : null}
          {activeTab === "More" ? (
            <MoreHubScreen
              key={moreSection}
              state={state}
              initialSection={moreSection}
              onUpdate={handleUpdate}
            />
          ) : null}
        </View>

        {/* Fixed Bottom Navigation */}
        <View style={styles.bottomNav}>
          {(
            [
              { id: "Today", icon: "home" },
              { id: "Study", icon: "school" },
              { id: "Train", icon: "barbell" },
              { id: "Books", icon: "book" },
              { id: "More", icon: "grid" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={styles.navItem}
              >
                <View style={[styles.navIconWrap, active && styles.navIconWrapActive]}>
                  <Ionicons
                    name={tab.icon}
                    size={19}
                    color={active ? COLORS.cyanBright : COLORS.textMuted}
                  />
                </View>
                <Text style={[styles.navLabel, active && styles.navLabelActive]}>{tab.id}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.bgBase,
    alignItems: "center",
    justifyContent: "center",
  },
  root: {
    flex: 1,
    backgroundColor: COLORS.bgBase,
  },
  topBar: {
    height: 54,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bgSurface,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  logoBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.cyanBright,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { color: "#04101F", fontSize: 14, fontWeight: "900" },
  brandName: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "900", letterSpacing: 0.6 },
  statsRow: { flexDirection: "row", gap: 8 },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.35)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  streakText: { color: COLORS.goldBright, fontSize: 12, fontWeight: "800" },
  xpPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(6,182,212,0.14)",
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.35)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  xpText: { color: COLORS.cyanBright, fontSize: 12, fontWeight: "800" },
  bottomNav: {
    height: 64,
    flexDirection: "row",
    backgroundColor: COLORS.bgSurface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  navIconWrap: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  navIconWrapActive: {
    backgroundColor: "rgba(6,182,212,0.16)",
  },
  navLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "800",
  },
  navLabelActive: {
    color: COLORS.cyanBright,
  },
});
