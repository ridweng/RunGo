import { FlatList, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";
import { colors } from "../theme/colors";

export function TeamScreen() {
  const teams = useQuery({ queryKey: ["teams"], queryFn: api.teams });

  return (
    <View style={styles.screen}>
      <Text style={styles.eyebrow}>Team league</Text>
      <Text style={styles.title}>City control leaderboard</Text>
      <FlatList
        data={teams.data ?? []}
        keyExtractor={(item) => item.teamId}
        contentContainerStyle={{ paddingTop: 18, gap: 12 }}
        renderItem={({ item, index }) => (
          <View style={styles.card}>
            <View style={[styles.swatch, { backgroundColor: item.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.teamName}>{index + 1}. {item.name}</Text>
              <Text style={styles.meta}>{item.city}, {item.country}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.score}>{item.score}</Text>
              <Text style={styles.meta}>{item.territories} zones</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, paddingTop: 76, backgroundColor: colors.ink },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 34, fontWeight: "900", marginTop: 8 },
  card: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    padding: 14,
  },
  swatch: { width: 18, height: 44, borderRadius: 4 },
  teamName: { color: colors.text, fontSize: 17, fontWeight: "900" },
  meta: { color: colors.muted, marginTop: 4, fontSize: 12 },
  score: { color: colors.lime, fontSize: 22, fontWeight: "900" },
});
