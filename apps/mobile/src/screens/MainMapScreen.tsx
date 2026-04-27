import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polygon, Polyline } from "react-native-maps";
import { useQuery } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Settings, Trophy, UserRound } from "lucide-react-native";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import { useRunStore } from "../state/runStore";
import { colors } from "../theme/colors";
import type { RootStackParamList } from "../navigation/types";

const toLatLng = ([longitude, latitude]: [number, number]) => ({ latitude, longitude });

export function MainMapScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "MainMap">) {
  const user = useAuthStore((state) => state.user);
  const setActiveRun = useRunStore((state) => state.setActiveRun);
  const resetTrace = useRunStore((state) => state.resetTrace);
  const [starting, setStarting] = useState(false);
  const cities = useQuery({ queryKey: ["cities"], queryFn: api.cities });
  const currentCity = useMemo(
    () => cities.data?.find((city) => city.name.toLowerCase() === user?.city.toLowerCase()) ?? cities.data?.[0],
    [cities.data, user?.city],
  );
  const trails = useQuery({ queryKey: ["trails", currentCity?.id], queryFn: () => api.trails(currentCity!.id), enabled: Boolean(currentCity) });
  const territories = useQuery({ queryKey: ["territories", currentCity?.id], queryFn: () => api.territories(currentCity!.id), enabled: Boolean(currentCity) });
  const teams = useQuery({ queryKey: ["teams"], queryFn: api.teams });
  const teamColors = new Map((teams.data ?? []).map((team) => [team.teamId, team.color]));

  async function startRun() {
    if (!currentCity) return;
    setStarting(true);
    try {
      const run = await api.startRun(currentCity.id);
      setActiveRun(run);
      resetTrace();
      navigation.navigate("RunTracking");
    } catch (error) {
      Alert.alert("Could not start run", error instanceof Error ? error.message : "Try again.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <View style={styles.screen}>
      {currentCity ? (
        <MapView
          style={StyleSheet.absoluteFillObject}
          customMapStyle={darkMapStyle}
          initialRegion={{
            latitude: currentCity.latitude,
            longitude: currentCity.longitude,
            latitudeDelta: 0.08,
            longitudeDelta: 0.08,
          }}
        >
          <Marker coordinate={{ latitude: currentCity.latitude, longitude: currentCity.longitude }} title={currentCity.name} pinColor={colors.lime} />
          {trails.data?.map((trail) => (
            <Polyline
              key={trail.id}
              coordinates={trail.geoJsonPath.coordinates.map(toLatLng)}
              strokeColor={trail.difficulty === "HARD" ? colors.rose : trail.difficulty === "MEDIUM" ? colors.orange : colors.cyan}
              strokeWidth={5}
            />
          ))}
          {territories.data?.map((territory) => (
            <Polygon
              key={territory.id}
              coordinates={(territory.geoJsonPolygon.coordinates[0] ?? []).map(toLatLng)}
              strokeColor={territory.controlledByTeamId ? teamColors.get(territory.controlledByTeamId) ?? colors.lime : colors.muted}
              fillColor={`${territory.controlledByTeamId ? teamColors.get(territory.controlledByTeamId) ?? colors.lime : colors.muted}33`}
              strokeWidth={2}
              tappable
              onPress={() => navigation.navigate("TerritoryDetails", { territoryId: territory.id })}
            />
          ))}
        </MapView>
      ) : null}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.eyebrow}>Current city</Text>
          <Text style={styles.city}>{currentCity ? `${currentCity.name}` : "Loading..."}</Text>
        </View>
        <View style={styles.iconRow}>
          <Pressable style={styles.iconButton} onPress={() => navigation.navigate("Team")}>
            <Trophy color={colors.lime} size={22} />
          </Pressable>
          <Pressable style={styles.iconButton} onPress={() => navigation.navigate("UserStats")}>
            <UserRound color={colors.cyan} size={22} />
          </Pressable>
          <Pressable style={styles.iconButton} onPress={() => navigation.navigate("ProfileSettings")}>
            <Settings color={colors.text} size={22} />
          </Pressable>
        </View>
      </View>
      <View style={styles.bottomPanel}>
        <Text style={styles.panelTitle}>Territory network</Text>
        <Text style={styles.panelCopy}>Trails and zones update through the API and are cached for fast map loading.</Text>
        <Pressable style={[styles.startButton, starting && { opacity: 0.6 }]} onPress={startRun} disabled={starting}>
          <Text style={styles.startLabel}>{starting ? "Starting..." : "Start Run"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  topBar: {
    position: "absolute",
    top: 52,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eyebrow: { color: colors.lime, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", fontWeight: "900" },
  city: { color: colors.text, fontSize: 26, fontWeight: "900" },
  iconRow: { flexDirection: "row", gap: 8 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomPanel: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    padding: 16,
  },
  panelTitle: { color: colors.text, fontSize: 20, fontWeight: "900" },
  panelCopy: { color: colors.muted, marginTop: 6, lineHeight: 20 },
  startButton: { marginTop: 14, minHeight: 56, borderRadius: 8, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  startLabel: { color: colors.ink, fontWeight: "900", fontSize: 17 },
});

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#111827" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#94A3B8" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#080A0F" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1F2937" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0F172A" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#13251C" }] },
];
