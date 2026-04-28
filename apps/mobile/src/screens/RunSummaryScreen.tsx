import { Pressable, StyleSheet, Text, View } from "react-native";
import type React from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Flame, Flag, Footprints, HeartPulse, Sparkles, Watch } from "lucide-react-native";
import { GlassCard } from "../components/GlassCard";
import { conquestSummaryStats } from "../features/territory/territoryUi";
import { PrimaryButton } from "../components/PrimaryButton";
import type { RootStackParamList } from "../navigation/types";
import { useRunStore } from "../state/runStore";
import { colors } from "../theme/colors";
import { formatDistance, formatDuration } from "../utils/format";

export function RunSummaryScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "RunSummary">) {
  const { t } = useTranslation();
  const summary = useRunStore((state) => state.latestSummary);

  if (!summary) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>{t("runSummary.emptyTitle")}</Text>
        <PrimaryButton label={t("runSummary.backToMap")} onPress={() => navigation.replace("MainMap")} />
      </View>
    );
  }

  const territoryClaims = summary.conquests.filter((conquest) => conquest.territoryId).length;
  const trailClaims = summary.conquests.filter((conquest) => conquest.trailId).length;
  const conquestSummary = summary.conquestSummary;
  const stats = conquestSummaryStats(conquestSummary, territoryClaims, trailClaims);

  return (
    <View style={styles.screen}>
      <View style={styles.burst}>
        <Sparkles color={colors.lime} size={42} />
      </View>
      <Text style={styles.eyebrow}>{t("runSummary.eyebrow")}</Text>
      <Text style={styles.title}>{t("runSummary.title")}</Text>
      <GlassCard style={{ marginTop: 18 }}>
        <View style={styles.row}>
          <Footprints color={colors.cyan} />
          <SummaryMetric label={t("runTracking.distance")} value={formatDistance(summary.run.distanceMeters)} />
          <SummaryMetric label={t("runTracking.duration")} value={formatDuration(summary.run.durationSeconds)} />
        </View>
        <View style={styles.row}>
          <Flag color={colors.lime} />
          <SummaryMetric label={t("runSummary.claimed")} value={String(stats.claimed)} />
          <SummaryMetric label={t("runSummary.stolen")} value={String(stats.stolen)} />
        </View>
        <View style={styles.scorePanel}>
          <SummaryMetric label={t("runSummary.reinforced")} value={String(stats.reinforced)} />
          <SummaryMetric label={t("runSummary.trails")} value={String(stats.trails)} />
          <SummaryMetric label={t("runSummary.teamPoints")} value={`+${stats.points}`} />
        </View>
        {stats.suspicious ? <Text style={styles.safetyCopy}>{t("runSummary.suspiciousReview")}</Text> : null}
        {(summary.run.externalProvider || summary.run.heartRateAvg || summary.run.caloriesBurned || summary.run.steps || summary.run.sourceDevice) ? (
          <View style={styles.healthPanel}>
            <View style={styles.healthHeader}>
              <Watch color={colors.cyan} size={18} />
              <Text style={styles.healthTitle}>{healthSyncLabel(summary.run.externalProvider, summary.run.externalSyncStatus, t)}</Text>
            </View>
            <View style={styles.healthGrid}>
              <HealthMetric icon={<HeartPulse color={colors.rose} size={16} />} label={t("runSummary.avgHr")} value={summary.run.heartRateAvg ? `${Math.round(summary.run.heartRateAvg)} bpm` : "--"} />
              <HealthMetric icon={<HeartPulse color={colors.rose} size={16} />} label={t("runSummary.maxHr")} value={summary.run.heartRateMax ? `${Math.round(summary.run.heartRateMax)} bpm` : "--"} />
              <HealthMetric icon={<Flame color={colors.orange} size={16} />} label={t("runSummary.calories")} value={summary.run.caloriesBurned ? `${Math.round(summary.run.caloriesBurned)} kcal` : "--"} />
              <HealthMetric icon={<Footprints color={colors.lime} size={16} />} label={t("runSummary.steps")} value={summary.run.steps ? String(summary.run.steps) : "--"} />
            </View>
            {summary.run.sourceDevice ? <Text style={styles.sourceDevice}>{t("runSummary.sourceDevice", { device: summary.run.sourceDevice })}</Text> : null}
          </View>
        ) : null}
      </GlassCard>
      <PrimaryButton label={t("runSummary.returnToMap")} onPress={() => navigation.replace("MainMap")} style={{ marginTop: 18 }} />
      <Pressable onPress={() => navigation.navigate("Team")} style={styles.secondary}>
        <Text style={styles.secondaryText}>{t("runSummary.viewLeaderboard")}</Text>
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

function healthSyncLabel(provider: string | null, status: string, t: TFunction) {
  if (!provider) return t("runSummary.healthNotEnabled");
  if (status === "FAILED") return t("runSummary.healthFailed");
  if (status === "IMPORTED") return t("runSummary.healthImported");
  if (provider === "APPLE_HEALTH") return t("runSummary.healthApple");
  if (provider === "ANDROID_HEALTH_CONNECT") return t("runSummary.healthConnect");
  return t("runSummary.healthGeneric");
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
  scorePanel: { flexDirection: "row", gap: 12, borderTopWidth: 1, borderColor: colors.border, paddingTop: 14, marginTop: 6 },
  safetyCopy: { color: colors.orange, lineHeight: 19, marginTop: 10, fontWeight: "700" },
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
