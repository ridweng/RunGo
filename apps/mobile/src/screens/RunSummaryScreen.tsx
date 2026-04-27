import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Flag, Footprints, Sparkles } from "lucide-react-native";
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

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: colors.ink },
  burst: { width: 72, height: 72, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(185,242,39,0.12)" },
  eyebrow: { color: colors.lime, marginTop: 22, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 42, fontWeight: "900", lineHeight: 46, marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 10 },
  metricValue: { color: colors.text, fontSize: 24, fontWeight: "900" },
  metricLabel: { color: colors.muted },
  secondary: { alignItems: "center", marginTop: 16 },
  secondaryText: { color: colors.cyan, fontWeight: "800" },
});
