import { Pressable, StyleSheet, Text, View } from "react-native";
import type React from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Flame, Flag, Footprints, HeartPulse, Sparkles, Watch } from "lucide-react-native";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";
import type { RootStackParamList } from "../navigation/types";
import { useRunStore } from "../state/runStore";
import { colors } from "../theme/colors";
import { formatDistance, formatDuration } from "../utils/format";

export function RunSummaryScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "RunSummary">) {
  const summary = useRunStore((state) => state.latestSummary);

  if (!summary) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>No run summary</Text>
        <PrimaryButton label="Back to map" onPress={() => navigation.replace("MainMap")} />
      </View>
    );
  }

  const territoryClaims = summary.conquests.filter((conquest) => conquest.territoryId).length;
  const trailClaims = summary.conquests.filter((conquest) => conquest.trailId).length;

  return (
    <View style={styles.screen}>
      <View style={styles.burst}>
        <Sparkles color={colors.lime} size={42} />
      </View>
      <Text style={styles.eyebrow}>Conquest complete</Text>
      <Text style={styles.title}>Your run changed the map.</Text>
      <GlassCard style={{ marginTop: 18 }}>
        <View style={styles.row}>
          <Footprints color={colors.cyan} />
          <SummaryMetric label="Distance" value={formatDistance(summary.run.distanceMeters)} />
          <SummaryMetric label="Duration" value={formatDuration(summary.run.durationSeconds)} />
        </View>
        <View style={styles.row}>
          <Flag color={colors.lime} />
          <SummaryMetric label="Trails" value={String(trailClaims)} />
          <SummaryMetric label="Territories" value={String(territoryClaims)} />
        </View>
        {(summary.run.externalProvider || summary.run.heartRateAvg || summary.run.caloriesBurned || summary.run.steps || summary.run.sourceDevice) ? (
          <View style={styles.healthPanel}>
            <View style={styles.healthHeader}>
              <Watch color={colors.cyan} size={18} />
              <Text style={styles.healthTitle}>{healthSyncLabel(summary.run.externalProvider, summary.run.externalSyncStatus)}</Text>
            </View>
            <View style={styles.healthGrid}>
              <HealthMetric icon={<HeartPulse color={colors.rose} size={16} />} label="Avg HR" value={summary.run.heartRateAvg ? `${Math.round(summary.run.heartRateAvg)} bpm` : "--"} />
              <HealthMetric icon={<HeartPulse color={colors.rose} size={16} />} label="Max HR" value={summary.run.heartRateMax ? `${Math.round(summary.run.heartRateMax)} bpm` : "--"} />
              <HealthMetric icon={<Flame color={colors.orange} size={16} />} label="Calories" value={summary.run.caloriesBurned ? `${Math.round(summary.run.caloriesBurned)} kcal` : "--"} />
              <HealthMetric icon={<Footprints color={colors.lime} size={16} />} label="Steps" value={summary.run.steps ? String(summary.run.steps) : "--"} />
            </View>
            {summary.run.sourceDevice ? <Text style={styles.sourceDevice}>Source device: {summary.run.sourceDevice}</Text> : null}
          </View>
        ) : null}
      </GlassCard>
      <PrimaryButton label="Return to map" onPress={() => navigation.replace("MainMap")} style={{ marginTop: 18 }} />
      <Pressable onPress={() => navigation.navigate("Team")} style={styles.secondary}>
        <Text style={styles.secondaryText}>View team leaderboard</Text>
      </Pressable>
    </View>
  );
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function HealthMetric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={styles.healthMetric}>
      {icon}
      <Text style={styles.healthMetricValue}>{value}</Text>
      <Text style={styles.healthMetricLabel}>{label}</Text>
    </View>
  );
}

function healthSyncLabel(provider: string | null, status: string) {
  if (!provider) return "Health sync not enabled";
  if (status === "FAILED") return "Health sync failed";
  if (status === "IMPORTED") return "Imported from health provider";
  if (provider === "APPLE_HEALTH") return "Synced to Apple Health";
  if (provider === "ANDROID_HEALTH_CONNECT") return "Synced to Health Connect";
  return "Synced to health provider";
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: colors.ink },
  burst: { width: 72, height: 72, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(185,242,39,0.12)" },
  eyebrow: { color: colors.lime, marginTop: 22, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 42, fontWeight: "900", lineHeight: 46, marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 10 },
  metricValue: { color: colors.text, fontSize: 24, fontWeight: "900" },
  metricLabel: { color: colors.muted },
  healthPanel: { borderTopWidth: 1, borderColor: colors.border, marginTop: 8, paddingTop: 14, gap: 12 },
  healthHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  healthTitle: { color: colors.text, fontWeight: "900" },
  healthGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  healthMetric: { width: "48%", borderRadius: 8, backgroundColor: "rgba(8,10,15,0.55)", padding: 10, gap: 4 },
  healthMetricValue: { color: colors.text, fontWeight: "900" },
  healthMetricLabel: { color: colors.muted, fontSize: 11 },
  sourceDevice: { color: colors.muted, fontSize: 12 },
  secondary: { alignItems: "center", marginTop: 16 },
  secondaryText: { color: colors.cyan, fontWeight: "800" },
});
