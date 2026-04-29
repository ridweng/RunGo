import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, ActivityIndicator, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import MapView, { Circle, Marker, Polygon, Polyline } from "react-native-maps";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Crosshair, LocateFixed, Settings, Trophy, UserRound } from "lucide-react-native";
import { useFocusEffect } from "@react-navigation/native";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import { useRunStore } from "../state/runStore";
import { colors } from "../theme/colors";
import type { RootStackParamList } from "../navigation/types";
import { canStartRun, territoryStateFill, territoryStateStroke } from "../features/territory/territoryUi";
import { useLocationSource } from "../features/devGps/DevGpsSimulatorProvider";

const toLatLng = ([longitude, latitude]: [number, number]) => ({ latitude, longitude });
const CONQUEST_RADIUS_METERS = 100;
const speedPresetLabels = {
  walk: "map.devGpsWalk",
  jog: "map.devGpsJog",
  run: "map.devGpsRun",
} as const;

export function MainMapScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "MainMap">) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const setActiveRun = useRunStore((state) => state.setActiveRun);
  const resetTrace = useRunStore((state) => state.resetTrace);
  const setSummary = useRunStore((state) => state.setSummary);
  const latestSummary = useRunStore((state) => state.latestSummary);
  const activeRun = useRunStore((state) => state.activeRun);
  const lastFinishError = useRunStore((state) => state.lastFinishError);
  const setLastFinishError = useRunStore((state) => state.setLastFinishError);
  const [starting, setStarting] = useState(false);
  const [customSpeedInput, setCustomSpeedInput] = useState("3");
  const mapRef = useRef<MapView | null>(null);
  const centeredOnceRef = useRef(false);
  const {
    permissionLoading,
    location,
    locationLoading,
    locationError,
    requestPermission,
    refreshPermission,
    openLocationSettings,
    hasGpsPermission,
    permissionDenied,
    simulatorAvailable,
    simulatorEnabled,
    setSimulatorEnabled,
    locationSource,
    speedPreset,
    setSpeedPreset,
    setCustomSpeedMetersPerSecond,
    speedMetersPerSecond,
    setJoystickVector,
    resetToRealGps,
    jumpToLondon,
    jumpToSantiago,
    poorAccuracyEnabled,
    setPoorAccuracyEnabled,
    simulateDeniedEnabled,
    setSimulateDeniedEnabled,
  } = useLocationSource();
  const cities = useQuery({ queryKey: ["cities"], queryFn: api.cities });
  const currentCity = useMemo(
    () => cities.data?.find((city) => city.name.toLowerCase() === user?.city.toLowerCase()) ?? cities.data?.[0],
    [cities.data, user?.city],
  );
  const trails = useQuery({ queryKey: ["trails", currentCity?.id], queryFn: () => api.trails(currentCity!.id), enabled: Boolean(currentCity) });
  const territories = useQuery({ queryKey: ["territories", currentCity?.id], queryFn: () => api.territories(currentCity!.id), enabled: Boolean(currentCity) });
  const mapState = useQuery({
    queryKey: ["map-state", currentCity?.id, location?.latitude?.toFixed(4), location?.longitude?.toFixed(4), locationSource],
    queryFn: () => api.mapState({ ...(currentCity?.id ? { cityId: currentCity.id } : {}), lat: location!.latitude, lng: location!.longitude, radius: 1400 }),
    enabled: Boolean(currentCity && location && hasGpsPermission),
    refetchInterval: 30_000,
  });
  const teams = useQuery({ queryKey: ["teams"], queryFn: api.teams });
  const receivedInvites = useQuery({ queryKey: ["team-invites", "received"], queryFn: api.receivedTeamInvites });
  const teamColors = new Map((teams.data ?? []).map((team) => [team.teamId, team.color]));
  const currentTeam = teams.data?.find((team) => team.teamId === user?.teamId);
  const pendingInviteCount = receivedInvites.data?.filter((invite) => invite.status === "PENDING").length ?? 0;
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
  const nearestCell = useMemo(() => {
    if (!location || !mapState.data?.cells.length) return null;
    return [...mapState.data.cells]
      .map((cell) => ({ cell, distance: distanceMeters(location, { latitude: cell.centerLat, longitude: cell.centerLng }) }))
      .sort((a, b) => a.distance - b.distance)[0] ?? null;
  }, [location, mapState.data?.cells]);
  const nearestTrail = useMemo(() => {
    const sourceTrails = mapState.data?.trails ?? trails.data ?? [];
    if (!location || !sourceTrails.length) return null;
    return sourceTrails
      .map((trail) => ({
        trail,
        distance: Math.min(...trail.geoJsonPath.coordinates.map(([longitude, latitude]) => distanceMeters(location, { latitude, longitude }))),
      }))
      .sort((a, b) => a.distance - b.distance)[0] ?? null;
  }, [location, mapState.data?.trails, trails.data]);
  const nearestZone = useMemo(() => {
    const sourceZones = mapState.data?.zones ?? territories.data ?? [];
    if (!location || !sourceZones.length) return null;
    return sourceZones
      .map((zone) => ({ zone, distance: distanceMeters(location, polygonCenter(zone.geoJsonPolygon.coordinates[0] ?? [])) }))
      .sort((a, b) => a.distance - b.distance)[0] ?? null;
  }, [location, mapState.data?.zones, territories.data]);
  const nearestEligible = mapState.data?.eligibleTargets[0] ?? null;
  const currentStatus = nearestEligible?.state ?? nearestCell?.cell.status ?? nearestZone?.zone.status ?? null;
  const claimable = currentStatus === "NEUTRAL" || currentStatus === "VULNERABLE";
  const reinforceable = currentStatus === "OWNED_BY_MY_TEAM" || currentStatus === "PROTECTED_COOLDOWN";
  const stealable = currentStatus === "OWNED_BY_ENEMY" || currentStatus === "CONTESTED";

  const joystickResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          if (!simulatorEnabled) setSimulatorEnabled(true);
        },
        onPanResponderMove: (_, gestureState) => {
          setJoystickVector({
            x: Math.max(-1, Math.min(1, gestureState.dx / 44)),
            y: Math.max(-1, Math.min(1, -gestureState.dy / 44)),
          });
        },
        onPanResponderRelease: () => setJoystickVector({ x: 0, y: 0 }),
        onPanResponderTerminate: () => setJoystickVector({ x: 0, y: 0 }),
      }),
    [setJoystickVector, setSimulatorEnabled, simulatorEnabled],
  );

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
      setLastFinishError(null);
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

  function centerOnCurrentPosition() {
    if (!location) return;
    mapRef.current?.animateToRegion(
      {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      },
      250,
    );
  }

  async function copyCurrentCoordinates() {
    if (!location) return;
    const text = `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
    const clipboard = (globalThis as { navigator?: { clipboard?: { writeText?: (value: string) => Promise<void> } } }).navigator?.clipboard;
    try {
      if (!clipboard?.writeText) throw new Error("clipboard_unavailable");
      await clipboard.writeText(text);
      Alert.alert(t("map.devGpsTitle"), t("map.devGpsCopied", { coords: text }));
    } catch {
      Alert.alert(t("map.devGpsTitle"), text);
    }
  }

  function applyCustomSpeed() {
    const parsed = Number(customSpeedInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setSpeedPreset("custom");
    setCustomSpeedMetersPerSecond(parsed);
  }

  return (
    <View style={styles.screen}>
      {mapVisible && activeCity ? (
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          customMapStyle={darkMapStyle}
          showsUserLocation={locationSource === "REAL"}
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
      {simulatorAvailable ? (
        <View style={styles.devPanel}>
          <Text style={styles.devTitle}>{t("map.devGpsTitle")}</Text>
          <Text style={styles.devMeta}>
            {t("map.devGpsSource")}: {locationSource} {activeRun?.id ? `| ${t("map.devGpsRunId")}: ${activeRun.id.slice(0, 8)}` : ""}
          </Text>
          <Text style={styles.devMeta}>
            {location ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` : "--"}
          </Text>
          <Text style={styles.devMeta}>
            {t("map.devGpsSpeed")}: {speedMetersPerSecond.toFixed(1)} m/s
          </Text>
          <View style={styles.speedRow}>
            {(["walk", "jog", "run"] as const).map((preset) => (
              <Pressable key={preset} style={[styles.devChip, speedPreset === preset && styles.devChipActive]} onPress={() => setSpeedPreset(preset)}>
                <Text style={[styles.devChipLabel, speedPreset === preset && styles.devChipLabelActive]}>{t(speedPresetLabels[preset])}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.customSpeedRow}>
            <TextInput
              value={customSpeedInput}
              onChangeText={setCustomSpeedInput}
              onEndEditing={applyCustomSpeed}
              keyboardType="decimal-pad"
              placeholder="3.0"
              placeholderTextColor={colors.muted}
              style={styles.customSpeedInput}
            />
            <Pressable style={styles.devButton} onPress={applyCustomSpeed}>
              <Text style={styles.devButtonLabel}>{t("map.devGpsCustom")}</Text>
            </Pressable>
          </View>
          <View style={styles.trackpad} {...joystickResponder.panHandlers}>
            <View style={styles.trackpadKnob}>
              <Crosshair color={colors.ink} size={18} />
            </View>
          </View>
          <View style={styles.devButtonGrid}>
            <Pressable style={styles.devButton} onPress={() => setSimulatorEnabled(!simulatorEnabled)}>
              <Text style={styles.devButtonLabel}>{simulatorEnabled ? t("map.devGpsDisable") : t("map.devGpsEnable")}</Text>
            </Pressable>
            <Pressable style={styles.devButton} onPress={resetToRealGps}>
              <Text style={styles.devButtonLabel}>{t("map.devGpsReset")}</Text>
            </Pressable>
            <Pressable style={styles.devButton} onPress={centerOnCurrentPosition}>
              <Text style={styles.devButtonLabel}>{t("map.devGpsCenter")}</Text>
            </Pressable>
            <Pressable style={styles.devButton} onPress={() => void copyCurrentCoordinates()}>
              <Text style={styles.devButtonLabel}>{t("map.devGpsCopy")}</Text>
            </Pressable>
            <Pressable style={styles.devButton} onPress={jumpToLondon}>
              <Text style={styles.devButtonLabel}>{t("map.devGpsJumpLondon")}</Text>
            </Pressable>
            <Pressable style={styles.devButton} onPress={jumpToSantiago}>
              <Text style={styles.devButtonLabel}>{t("map.devGpsJumpSantiago")}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {simulatorAvailable ? (
        <View style={styles.debugPanel}>
          <Text style={styles.debugTitle}>{t("map.debugTitle")}</Text>
          <Text style={styles.debugLine}>{t("map.debugNearestCell")}: {nearestCell ? `${nearestCell.cell.id.slice(0, 8)} (${Math.round(nearestCell.distance)}m)` : "--"}</Text>
          <Text style={styles.debugLine}>{t("map.debugNearestTrail")}: {nearestTrail ? `${nearestTrail.trail.name} (${Math.round(nearestTrail.distance)}m)` : "--"}</Text>
          <Text style={styles.debugLine}>{t("map.debugNearestZone")}: {nearestZone ? `${nearestZone.zone.name} (${Math.round(nearestZone.distance)}m)` : "--"}</Text>
          <Text style={styles.debugLine}>{t("map.debugDistance")}: {nearestEligible ? `${Math.round(nearestEligible.distanceMeters)}m` : "--"}</Text>
          <Text style={styles.debugLine}>{t("map.debugActions")}: C={claimable ? "Y" : "N"} R={reinforceable ? "Y" : "N"} S={stealable ? "Y" : "N"}</Text>
          <Text style={styles.debugLine}>{t("map.debugRadius")}: {mapState.data?.rules.hexClaimRadiusMeters ?? CONQUEST_RADIUS_METERS}m</Text>
          <Text style={styles.debugLine}>{t("map.debugProgress")}: {nearestZone?.zone.controlStrength ?? 0}</Text>
          <Text style={styles.debugLine}>{t("map.debugFetch")}: {mapState.fetchStatus}/{mapState.status}</Text>
          <Text style={styles.debugLine}>{t("map.debugSummary")}: {latestSummary ? `${latestSummary.conquestSummary.pointsAwarded} pts, suspicious=${latestSummary.conquestSummary.suspicious}` : "--"}</Text>
          <Text style={styles.debugLine}>{t("map.debugValidation")}: {lastFinishError ?? (latestSummary?.conquestSummary.suspicious ? "SUSPICIOUS" : "--")}</Text>
          <Text style={styles.debugLine}>{t("map.debugTeam")}: {user?.teamId ?? "--"} / {currentTeam?.color ?? "--"}</Text>
          <Text style={styles.debugLine}>{t("map.debugCity")}: {activeCity?.id ?? "--"}</Text>
          <View style={styles.debugActions}>
            <Pressable style={styles.debugActionButton} onPress={() => void mapState.refetch()}>
              <Text style={styles.debugActionLabel}>{t("map.debugRefresh")}</Text>
            </Pressable>
            <Pressable style={styles.debugActionButton} onPress={() => console.log("Visible territory ids", (mapState.data?.zones ?? territories.data ?? []).map((item) => item.id))}>
              <Text style={styles.debugActionLabel}>{t("map.debugLogTerritories")}</Text>
            </Pressable>
            <Pressable style={styles.debugActionButton} onPress={() => { resetTrace(); setSummary(null); setLastFinishError(null); queryClient.removeQueries({ queryKey: ["runs"] }); }}>
              <Text style={styles.debugActionLabel}>{t("map.debugClearRunCache")}</Text>
            </Pressable>
            <Pressable style={styles.debugActionButton} onPress={() => queryClient.removeQueries({ queryKey: ["map-state"] })}>
              <Text style={styles.debugActionLabel}>{t("map.debugClearMapCache")}</Text>
            </Pressable>
            <Pressable style={[styles.debugActionButton, poorAccuracyEnabled && styles.debugActionButtonActive]} onPress={() => setPoorAccuracyEnabled(!poorAccuracyEnabled)}>
              <Text style={styles.debugActionLabel}>{t("map.debugPoorAccuracy")}</Text>
            </Pressable>
            <Pressable style={[styles.debugActionButton, simulateDeniedEnabled && styles.debugActionButtonActive]} onPress={() => setSimulateDeniedEnabled(!simulateDeniedEnabled)}>
              <Text style={styles.debugActionLabel}>{t("map.debugGpsDenied")}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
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
  devPanel: {
    position: "absolute",
    top: 120,
    right: 16,
    width: 220,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    padding: 12,
    gap: 8,
  },
  devTitle: { color: colors.cyan, fontWeight: "900", fontSize: 16 },
  devMeta: { color: colors.text, fontSize: 12 },
  speedRow: { flexDirection: "row", gap: 6 },
  devChip: { flex: 1, borderRadius: 8, borderWidth: 1, borderColor: colors.border, paddingVertical: 8, alignItems: "center" },
  devChipActive: { backgroundColor: colors.lime, borderColor: colors.lime },
  devChipLabel: { color: colors.text, fontSize: 11, fontWeight: "700" },
  devChipLabelActive: { color: colors.ink },
  customSpeedRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  customSpeedInput: { flex: 1, minHeight: 38, borderWidth: 1, borderColor: colors.border, borderRadius: 8, color: colors.text, paddingHorizontal: 10 },
  trackpad: { height: 108, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass, alignItems: "center", justifyContent: "center" },
  trackpadKnob: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  devButtonGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  devButton: { minHeight: 34, paddingHorizontal: 10, borderRadius: 8, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  devButtonLabel: { color: colors.text, fontSize: 11, fontWeight: "800" },
  debugPanel: {
    position: "absolute",
    left: 16,
    top: 120,
    width: 220,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(5, 7, 18, 0.94)",
    padding: 12,
    gap: 4,
  },
  debugTitle: { color: colors.lime, fontWeight: "900", fontSize: 16 },
  debugLine: { color: colors.text, fontSize: 11, lineHeight: 16 },
  debugActions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  debugActionButton: { paddingHorizontal: 8, minHeight: 30, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel },
  debugActionButtonActive: { backgroundColor: colors.rose },
  debugActionLabel: { color: colors.text, fontSize: 10, fontWeight: "800" },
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
