import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Circle, Marker, Polygon, Polyline } from "react-native-maps";
import { useQuery } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { LocateFixed, Settings, Trophy, UserRound } from "lucide-react-native";
import { useFocusEffect } from "@react-navigation/native";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import { useRunStore } from "../state/runStore";
import { colors } from "../theme/colors";
import type { RootStackParamList } from "../navigation/types";
import { useGpsAccess } from "../hooks/useGpsAccess";
import { canStartRun, territoryStateFill, territoryStateStroke } from "../features/territory/territoryUi";

const toLatLng = ([longitude, latitude]: [number, number]) => ({ latitude, longitude });
const CONQUEST_RADIUS_METERS = 100;

export function MainMapScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "MainMap">) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const setActiveRun = useRunStore((state) => state.setActiveRun);
  const resetTrace = useRunStore((state) => state.resetTrace);
  const [starting, setStarting] = useState(false);
  const mapRef = useRef<MapView | null>(null);
  const centeredOnceRef = useRef(false);
  const { permission, permissionLoading, location, locationLoading, locationError, requestPermission, refreshPermission, openLocationSettings, hasGpsPermission } = useGpsAccess();
  const cities = useQuery({ queryKey: ["cities"], queryFn: api.cities });
  const currentCity = useMemo(
    () => cities.data?.find((city) => city.name.toLowerCase() === user?.city.toLowerCase()) ?? cities.data?.[0],
    [cities.data, user?.city],
  );
  const trails = useQuery({ queryKey: ["trails", currentCity?.id], queryFn: () => api.trails(currentCity!.id), enabled: Boolean(currentCity) });
  const territories = useQuery({ queryKey: ["territories", currentCity?.id], queryFn: () => api.territories(currentCity!.id), enabled: Boolean(currentCity) });
  const mapState = useQuery({
    queryKey: ["map-state", currentCity?.id, location?.latitude?.toFixed(4), location?.longitude?.toFixed(4)],
    queryFn: () => api.mapState({ ...(currentCity?.id ? { cityId: currentCity.id } : {}), lat: location!.latitude, lng: location!.longitude, radius: 1400 }),
    enabled: Boolean(currentCity && location && hasGpsPermission),
    refetchInterval: 30_000,
  });
  const teams = useQuery({ queryKey: ["teams"], queryFn: api.teams });
  const receivedInvites = useQuery({ queryKey: ["team-invites", "received"], queryFn: api.receivedTeamInvites });
  const teamColors = new Map((teams.data ?? []).map((team) => [team.teamId, team.color]));
  const currentTeam = teams.data?.find((team) => team.teamId === user?.teamId);
  const pendingInviteCount = receivedInvites.data?.filter((invite) => invite.status === "PENDING").length ?? 0;
  const permissionDenied = permission ? permission.status !== "granted" : false;
  const activeCity = currentCity ?? null;
  const mapVisible = hasGpsPermission && Boolean(location) && Boolean(currentCity);
  const startRunEnabled = canStartRun({ hasGpsPermission, hasLocation: Boolean(location), hasCity: Boolean(currentCity), hasTeam: Boolean(user?.teamId), starting });
  const nearbyTerritory = useMemo(() => {
    if (mapState.data?.eligibleTargets[0]) return { territory: { name: mapState.data.eligibleTargets[0].name, id: mapState.data.eligibleTargets[0].id }, distance: mapState.data.eligibleTargets[0].distanceMeters };
    if (!location || !territories.data) return null;
    return territories.data
      .map((territory) => ({ territory, distance: distanceMeters(location, polygonCenter(territory.geoJsonPolygon.coordinates[0] ?? [])) }))
      .filter((item) => item.distance <= CONQUEST_RADIUS_METERS && item.territory.controlledByTeamId !== user?.teamId)
      .sort((a, b) => a.distance - b.distance)[0] ?? null;
  }, [location, territories.data, user?.teamId]);

  useFocusEffect(
    useCallback(() => {
      void refreshPermission(false);
    }, [refreshPermission]),
  );

  useEffect(() => {
    if (!location || !mapVisible || centeredOnceRef.current) return;
    mapRef.current?.animateToRegion(
      {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      },
      350,
    );
    centeredOnceRef.current = true;
  }, [location, mapVisible]);

  useEffect(() => {
    if (!hasGpsPermission) {
      centeredOnceRef.current = false;
      return;
    }
    centeredOnceRef.current = false;
  }, [hasGpsPermission]);

  async function startRun() {
    if (starting) return;
    if (!currentCity) {
      Alert.alert(t("alerts.startRunFailed"), t("map.locationLoadingBody"));
      return;
    }
    if (!startRunEnabled) {
      if (!hasGpsPermission) {
        Alert.alert(t("alerts.locationRequired"), t("map.locationRequiredBody"));
      } else if (!user?.teamId) {
        Alert.alert(t("alerts.startRunFailed"), t("map.teamRequiredBody"));
      } else if (!location) {
        Alert.alert(t("alerts.locationRequired"), t("map.locationLoadingBody"));
      } else {
        Alert.alert(t("alerts.locationRequired"), t("map.locationRequiredBody"));
      }
      return;
    }
    setStarting(true);
    try {
      const run = await api.startRun(currentCity.id);
      setActiveRun(run);
      resetTrace();
      navigation.navigate("RunTracking");
    } catch (error) {
      Alert.alert(t("alerts.startRunFailed"), error instanceof Error ? error.message : t("common.tryAgain"));
    } finally {
      setStarting(false);
    }
  }

  async function handleOpenSettings() {
    const opened = await openLocationSettings();
    if (!opened) {
      Alert.alert(t("map.locationSettingsUnavailableTitle"), t("map.locationSettingsUnavailableBody"));
    }
  }

  return (
    <View style={styles.screen}>
      {mapVisible && activeCity ? (
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          customMapStyle={darkMapStyle}
          showsUserLocation
          initialRegion={{
            latitude: location!.latitude,
            longitude: location!.longitude,
            latitudeDelta: 0.025,
            longitudeDelta: 0.025,
          }}
        >
          <Marker coordinate={location!} title={t("map.you")} pinColor={colors.cyan} />
          <Circle center={location!} radius={CONQUEST_RADIUS_METERS} strokeColor="rgba(56,232,255,0.95)" fillColor="rgba(56,232,255,0.14)" strokeWidth={2} />
          <Marker coordinate={{ latitude: activeCity.latitude, longitude: activeCity.longitude }} title={activeCity.name} pinColor={colors.lime} />
          {mapState.data?.cells.map((cell) => (
            <Polygon
              key={cell.id}
              coordinates={(cell.polygonGeoJson.coordinates[0] ?? []).map(toLatLng)}
              strokeColor={territoryStateStroke(cell.status, cell.ownerTeamId, user?.teamId ?? null, teamColors)}
              fillColor={territoryStateFill(cell.status, cell.ownerTeamId, user?.teamId ?? null, teamColors)}
              strokeWidth={cell.status === "PROTECTED_COOLDOWN" || cell.status === "CAPTURING" ? 3 : 1}
            />
          ))}
          {(mapState.data?.trails ?? trails.data ?? []).map((trail) => (
            <Polyline
              key={trail.id}
              coordinates={trail.geoJsonPath.coordinates.map(toLatLng)}
              strokeColor={territoryStateStroke(trail.status ?? "NEUTRAL", trail.ownerTeamId ?? null, user?.teamId ?? null, teamColors)}
              strokeWidth={trail.status === "VULNERABLE" ? 7 : 5}
            />
          ))}
          {(mapState.data?.zones ?? territories.data ?? []).map((territory) => (
            <Polygon
              key={territory.id}
              coordinates={(territory.geoJsonPolygon.coordinates[0] ?? []).map(toLatLng)}
              strokeColor={territoryStateStroke(territory.status ?? "NEUTRAL", territory.controlledByTeamId, user?.teamId ?? null, teamColors)}
              fillColor={territoryStateFill(territory.status ?? "NEUTRAL", territory.controlledByTeamId, user?.teamId ?? null, teamColors)}
              strokeWidth={nearbyTerritory?.territory.id === territory.id ? 4 : 2}
              tappable
              onPress={() => navigation.navigate("TerritoryDetails", { territoryId: territory.id })}
            />
          ))}
        </MapView>
      ) : (
        <View style={styles.gpsGate}>
          <View style={styles.gpsCard}>
            <LocateFixed color={colors.cyan} size={34} />
            <Text style={styles.gpsTitle}>{t("map.gpsRequiredTitle")}</Text>
            <Text style={styles.gpsCopy}>{permissionDenied ? t("map.gpsRequiredCopy") : t("map.locationRequestCopy")}</Text>
            {(permissionLoading || locationLoading) && !permissionDenied ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={colors.lime} />
                <Text style={styles.loadingLabel}>{t("map.locationLoading")}</Text>
              </View>
            ) : null}
            {locationError ? <Text style={styles.errorCopy}>{t("map.locationReadFailed")}</Text> : null}
            {permissionDenied || locationError ? (
              <Pressable style={styles.settingsButton} onPress={handleOpenSettings}>
                <Text style={styles.settingsLabel}>{t("map.openLocationSettings")}</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.settingsButton} onPress={() => void requestPermission()}>
                <Text style={styles.settingsLabel}>{t("map.enableLocation")}</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
      <View style={styles.topBar}>
        <Pressable style={[styles.teamButton, { borderColor: currentTeam?.color ?? colors.cyan }]} onPress={() => navigation.navigate("Team")}>
          <Trophy color={currentTeam?.color ?? colors.lime} size={24} />
          {pendingInviteCount ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{pendingInviteCount}</Text>
            </View>
          ) : null}
        </Pressable>
        <View style={{ flex: 1 }} />
        <View style={styles.iconRow}>
          <Pressable style={styles.iconButton} onPress={() => navigation.navigate("UserStats")}>
            <UserRound color={colors.cyan} size={22} />
          </Pressable>
          <Pressable style={styles.iconButton} onPress={() => navigation.navigate("ProfileSettings")}>
            <Settings color={colors.text} size={22} />
          </Pressable>
        </View>
      </View>
      <View style={styles.bottomPanel}>
        <Text style={styles.panelTitle}>{mapVisible && nearbyTerritory ? t("map.territoryInRange", { name: nearbyTerritory.territory.name }) : t("map.territoryScanner")}</Text>
        <Text style={styles.panelCopy}>{mapVisible ? nearbyTerritory ? t("map.scannerNearby") : t("map.scannerDefault") : locationError ? t("map.locationReadFailed") : t("map.gpsRequiredCopy")}</Text>
        {mapVisible && mapState.data ? (
          <View style={styles.conquestStrip}>
            <ConquestPill label={t("map.pillCells")} value={String(mapState.data.cells.length)} />
            <ConquestPill label={t("map.pillHold")} value={`${mapState.data.rules.zoneHoldSeconds}s`} />
            <ConquestPill label={t("map.pillTrail")} value={`${Math.round(mapState.data.rules.trailCompletionThreshold * 100)}%`} />
          </View>
        ) : null}
        {mapVisible && mapState.data?.eligibleTargets.length ? (
          <Text style={styles.panelHint}>{t("map.safetyHint")}</Text>
        ) : null}
        {mapVisible && mapState.isError ? <Text style={styles.panelHint}>{t("map.mapStateError")}</Text> : null}
        {mapVisible && !mapState.isLoading && mapState.data && mapState.data.eligibleTargets.length === 0 ? <Text style={styles.panelHint}>{t("map.noNearbyTargets")}</Text> : null}
        {!mapVisible && !permissionDenied ? <Text style={styles.panelHint}>{t("map.locationLoadingBody")}</Text> : null}
        <Pressable
          style={[styles.startButton, (!startRunEnabled || starting) && styles.startButtonDisabled]}
          onPress={startRun}
          accessibilityRole="button"
          accessibilityState={{ disabled: !startRunEnabled || starting }}
        >
          <Text style={styles.startLabel}>{starting ? t("map.starting") : nearbyTerritory && mapVisible ? t("map.startConquestRun") : t("map.startRun")}</Text>
        </Pressable>
        {!startRunEnabled && !starting ? <Text style={styles.panelHint}>{!user?.teamId ? t("map.teamRequiredBody") : t("map.startRunDisabled")}</Text> : null}
      </View>
    </View>
  );
}

function ConquestPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.conquestPill}>
      <Text style={styles.pillValue}>{value}</Text>
      <Text style={styles.pillLabel}>{label}</Text>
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
    gap: 10,
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconRow: { flexDirection: "row", gap: 8 },
  teamButton: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 2,
    backgroundColor: colors.glass,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.rose,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  badgeText: { color: colors.text, fontSize: 11, fontWeight: "900" },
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
  panelHint: { color: colors.muted, marginTop: 8, fontSize: 12, lineHeight: 17 },
  conquestStrip: { flexDirection: "row", gap: 8, marginTop: 12 },
  conquestPill: { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: "rgba(8,10,15,0.55)", padding: 10 },
  pillValue: { color: colors.text, fontWeight: "900", fontSize: 18 },
  pillLabel: { color: colors.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 1 },
  startButton: { marginTop: 14, minHeight: 56, borderRadius: 8, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  startButtonDisabled: { opacity: 0.42 },
  startLabel: { color: colors.ink, fontWeight: "900", fontSize: 17 },
  gpsGate: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 120,
  },
  gpsCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    padding: 22,
    alignItems: "center",
    gap: 12,
  },
  gpsTitle: { color: colors.text, fontSize: 24, fontWeight: "900", textAlign: "center" },
  gpsCopy: { color: colors.muted, textAlign: "center", lineHeight: 21 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  loadingLabel: { color: colors.text, fontWeight: "700" },
  errorCopy: { color: colors.rose, textAlign: "center", lineHeight: 20 },
  settingsButton: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  settingsLabel: { color: colors.text, fontWeight: "800" },
});

function polygonCenter(coordinates: [number, number][]) {
  const total = coordinates.reduce(
    (sum, [longitude, latitude]) => ({ latitude: sum.latitude + latitude, longitude: sum.longitude + longitude }),
    { latitude: 0, longitude: 0 },
  );
  const count = Math.max(coordinates.length, 1);
  return { latitude: total.latitude / count, longitude: total.longitude / count };
}

function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const earthRadius = 6371000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#111827" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#94A3B8" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#080A0F" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1F2937" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0F172A" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#13251C" }] },
];
