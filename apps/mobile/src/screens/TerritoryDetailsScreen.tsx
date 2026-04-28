import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { GlassCard } from "../components/GlassCard";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";
import { colors } from "../theme/colors";

export function TerritoryDetailsScreen({ route }: NativeStackScreenProps<RootStackParamList, "TerritoryDetails">) {
  const { t } = useTranslation();
  const territory = useQuery({ queryKey: ["territory", route.params.territoryId], queryFn: () => api.territory(route.params.territoryId) });

  return (
    <View style={styles.screen}>
      <Text style={styles.eyebrow}>{t("territory.eyebrow")}</Text>
      <Text style={styles.title}>{territory.data?.name ?? t("common.loading")}</Text>
      <GlassCard style={{ marginTop: 18 }}>
        <Text style={styles.label}>{t("territory.controlledBy")}</Text>
        <Text style={styles.value}>{territory.data?.controlledByTeamId ?? t("territory.unclaimed")}</Text>
        <Text style={styles.label}>{t("territory.validationShape")}</Text>
        <Text style={styles.value}>{territory.data ? t("territory.polygonPoints", { count: territory.data.geoJsonPolygon.coordinates[0]?.length ?? 0 }) : "--"}</Text>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, paddingTop: 76, backgroundColor: colors.ink },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 36, fontWeight: "900", marginTop: 8 },
  label: { color: colors.muted, marginTop: 12 },
  value: { color: colors.text, fontSize: 18, fontWeight: "800", marginTop: 4 },
});
