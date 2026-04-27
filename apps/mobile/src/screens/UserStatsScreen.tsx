import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { GlassCard } from "../components/GlassCard";
import { api } from "../services/api";
import { colors } from "../theme/colors";
import { formatDistance } from "../utils/format";

export function UserStatsScreen() {
  const runs = useQuery({ queryKey: ["my-runs"], queryFn: api.myRuns });
  const conquests = useQuery({ queryKey: ["my-conquests"], queryFn: api.myConquests });
  const totalDistance = (runs.data ?? []).reduce((total, run) => total + run.distanceMeters, 0);

  return (
    <View style={styles.screen}>
      <Text style={styles.eyebrow}>Personal stats</Text>
      <Text style={styles.title}>Your running signal</Text>
      <View style={styles.grid}>
        <Stat label="Runs" value={String(runs.data?.length ?? 0)} />
        <Stat label="Distance" value={formatDistance(totalDistance)} />
        <Stat label="Conquests" value={String(conquests.data?.length ?? 0)} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <GlassCard style={{ flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, paddingTop: 76, backgroundColor: colors.ink },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 36, fontWeight: "900", marginTop: 8 },
  grid: { flexDirection: "row", gap: 10, marginTop: 18 },
  statValue: { color: colors.text, fontSize: 24, fontWeight: "900" },
  statLabel: { color: colors.muted, marginTop: 4 },
});
