import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { GlassCard } from "../components/GlassCard";
import { CenterCloseButton } from "../components/CenterCloseButton";
import { api } from "../services/api";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors } from "../theme/colors";
import { formatDistance } from "../utils/format";

export function UserStatsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const runs = useQuery({ queryKey: ["my-runs"], queryFn: api.myRuns });
  const conquests = useQuery({ queryKey: ["my-conquests"], queryFn: api.myConquests });
  const totalDistance = (runs.data ?? []).reduce((total, run) => total + run.distanceMeters, 0);

  function close() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.replace("MainMap");
  }

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>{t("stats.eyebrow")}</Text>
        <Text style={styles.title}>{t("stats.title")}</Text>
        <View style={styles.grid}>
          <Stat label={t("stats.runs")} value={String(runs.data?.length ?? 0)} />
          <Stat label={t("stats.distance")} value={formatDistance(totalDistance)} />
          <Stat label={t("stats.conquests")} value={String(conquests.data?.length ?? 0)} />
        </View>
      </View>
      <CenterCloseButton label={t("common.close")} onPress={close} />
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
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { flex: 1, padding: 20, paddingTop: 76, paddingBottom: 112 },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 36, fontWeight: "900", marginTop: 8 },
  grid: { flexDirection: "row", gap: 10, marginTop: 18 },
  statValue: { color: colors.text, fontSize: 24, fontWeight: "900" },
  statLabel: { color: colors.muted, marginTop: 4 },
});
