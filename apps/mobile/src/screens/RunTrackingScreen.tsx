import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, PanResponder, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline, type MapPressEvent } from "react-native-maps";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { calculateAveragePaceSecondsPerKm, calculateTraceDistanceMeters, formatPace } from "@rungo/shared";
import { CenterCloseButton } from "../components/CenterCloseButton";
import { PrimaryButton } from "../components/PrimaryButton";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";
import { createHealthProvider } from "../infrastructure/health";
import { getHealthPreferences } from "../infrastructure/health/healthPreferences";
import { useRunStore } from "../state/runStore";
import { colors } from "../theme/colors";
import { formatDistance, formatDuration } from "../utils/format";
import { useLocationSource } from "../features/devGps/DevGpsSimulatorProvider";
import { shouldAppendRunTracePoint } from "../features/devGps/locationSource";
import { DevGpsOverlay } from "../features/devGps/DevGpsOverlay";
import { canUseTapToMove, type DevOverlayTab } from "../features/devGps/devOverlay";
import { resolveFinishRunErrorMessage } from "../features/devGps/finishError";
import { isMovementVectorActive, vectorFromJoystickGesture } from "../features/devGps/simulatorMath";
import { useAuthStore } from "../state/authStore";

export function RunTrackingScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "RunTracking">) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const activeRun = useRunStore((state) => state.activeRun);
  const trace = useRunStore((state) => state.trace);
  const addPoint = useRunStore((state) => state.addPoint);
  const setSummary = useRunStore((state) => state.setSummary);
  const setActiveRun = useRunStore((state) => state.setActiveRun);
  const resetTrace = useRunStore((state) => state.resetTrace);
  const setLastFinishError = useRunStore((state) => state.setLastFinishError);
  const [elapsed, setElapsed] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [customSpeedInput, setCustomSpeedInput] = useState("3");
  const [devToolsExpanded, setDevToolsExpanded] = useState(false);
  const [devOverlayTab, setDevOverlayTab] = useState<DevOverlayTab>("GPS");
  const mapRef = useRef<MapView | null>(null);
  const {
    activeLocation,
    currentGpsPoint,
    locationSource,
    hasGpsPermission,
    simulatorAvailable,
    simulatorEnabled,
    setSimulatorEnabled,
    speedPreset,
    setSpeedPreset,
    setCustomSpeedMetersPerSecond,
    speedMetersPerSecond,
    joystickVector,
    setJoystickVector,
    resetToRealGps,
    jumpToLondon,
    jumpToSantiago,
    moveToPoint,
    poorAccuracyEnabled,
    setPoorAccuracyEnabled,
    simulateDeniedEnabled,
    setSimulateDeniedEnabled,
    realLocation,
    simulatedLocation,
  } = useLocationSource();
  const tapToMoveEnabled = canUseTapToMove(simulatorAvailable, simulatorEnabled);

  useEffect(() => {
    if (!activeRun) navigation.replace("MainMap");
  }, [activeRun, navigation]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (activeRun) setElapsed(Math.floor((Date.now() - new Date(activeRun.startedAt).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRun]);

  useEffect(() => {
    if (!hasGpsPermission && locationSource === "REAL") {
      Alert.alert(t("alerts.locationRequired"), t("alerts.locationPermissionNeeded"));
    }
  }, [hasGpsPermission, locationSource, t]);

  useEffect(() => {
    if (!currentGpsPoint) return;
    const last = trace[trace.length - 1] ?? null;
    if (!shouldAppendRunTracePoint(last, currentGpsPoint)) return;
    addPoint(currentGpsPoint);
  }, [addPoint, currentGpsPoint, trace]);

  useEffect(() => {
    const next = trace[trace.length - 1] ?? currentGpsPoint;
    if (!next) return;
    mapRef.current?.animateToRegion({ latitude: next.latitude, longitude: next.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 250);
  }, [currentGpsPoint, trace]);

  const joystickResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: () => {
          if (!simulatorEnabled) setSimulatorEnabled(true);
        },
        onPanResponderMove: (_, gestureState) => {
          setJoystickVector(vectorFromJoystickGesture(gestureState.dx, gestureState.dy));
        },
        onPanResponderRelease: () => setJoystickVector({ x: 0, y: 0 }),
        onPanResponderTerminate: () => setJoystickVector({ x: 0, y: 0 }),
      }),
    [setJoystickVector, setSimulatorEnabled, simulatorEnabled],
  );

  const distance = useMemo(() => calculateTraceDistanceMeters(trace), [trace]);
  const pace = formatPace(calculateAveragePaceSecondsPerKm(distance, Math.max(elapsed, 1)));

  async function finish() {
    if (!activeRun) return;
    if (trace.length < 2) {
      Alert.alert(t("alerts.finishNeedsTraceTitle"), t("alerts.finishNeedsTraceBody"));
      return;
    }
    setFinishing(true);
    try {
      const summary = await api.finishRun(activeRun.id, trace, {
        locationSource,
        isDevSimulated: locationSource === "SIMULATED",
      });
      try {
        const preferences = await getHealthPreferences();
        if (preferences.provider && preferences.exportEnabled) {
          const healthProvider = createHealthProvider();
          const exportResult = await healthProvider.exportWorkout({
            id: summary.run.id,
            provider: preferences.provider,
            startTime: summary.run.startedAt,
            endTime: summary.run.endedAt ?? new Date().toISOString(),
            durationSeconds: summary.run.durationSeconds,
            distanceMeters: summary.run.distanceMeters,
            averagePace: summary.run.averagePace,
            gpsTrace: summary.run.gpsTrace,
            metadata: {
              app: "RunGo",
              runId: summary.run.id,
              cityId: summary.run.cityId,
              conquestIds: summary.conquests.map((conquest) => conquest.id),
              territoryIds: summary.conquests.map((conquest) => conquest.territoryId).filter(Boolean) as string[],
              trailIds: summary.conquests.map((conquest) => conquest.trailId).filter(Boolean) as string[],
            },
          });
          const healthMetadata: Parameters<typeof api.updateRunHealthMetadata>[1] = {
            externalProvider: exportResult.provider,
            externalSyncStatus: "SYNCED",
            syncedToHealthAt: exportResult.syncedAt,
          };
          if (exportResult.externalWorkoutId) healthMetadata.externalWorkoutId = exportResult.externalWorkoutId;
          const updatedRun = await api.updateRunHealthMetadata(summary.run.id, healthMetadata);
          summary.run = updatedRun;
        }
      } catch {
        const preferences = await getHealthPreferences();
        if (preferences.provider) {
          await api.updateRunHealthMetadata(summary.run.id, {
            externalProvider: preferences.provider,
            externalSyncStatus: "FAILED",
          });
        }
      }
      setSummary(summary);
      setLastFinishError(null);
      setActiveRun(null);
      resetTrace();
      navigation.replace("RunSummary");
    } catch (error) {
      const message = resolveFinishRunErrorMessage({
        isDevSimulatorRun: locationSource === "SIMULATED",
        apiMessage: error instanceof Error ? error.message : null,
        devSimulatorMessage: t("alerts.finishFailedDevSimulatorValidation"),
        fallbackMessage: t("common.tryAgain"),
      });
      setLastFinishError(message);
      Alert.alert(t("alerts.finishFailed"), message);
    } finally {
      setFinishing(false);
    }
  }

  function applyCustomSpeed() {
    const parsed = Number(customSpeedInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setSpeedPreset("custom");
    setCustomSpeedMetersPerSecond(parsed);
  }

  function centerOnCurrentPosition() {
    const next = trace[trace.length - 1] ?? currentGpsPoint;
    if (!next) return;
    mapRef.current?.animateToRegion({ latitude: next.latitude, longitude: next.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 250);
  }

  async function copyCurrentCoordinates() {
    const point = activeLocation ?? currentGpsPoint;
    if (!point) return;
    const text = `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`;
    const clipboard = (globalThis as { navigator?: { clipboard?: { writeText?: (value: string) => Promise<void> } } }).navigator?.clipboard;
    try {
      if (!clipboard?.writeText) throw new Error("clipboard_unavailable");
      await clipboard.writeText(text);
      Alert.alert(t("map.devGpsTitle"), t("map.devGpsCopied", { coords: text }));
    } catch {
      Alert.alert(t("map.devGpsTitle"), text);
    }
  }

  function handleMapPress(event: MapPressEvent) {
    if (!tapToMoveEnabled) return;
    moveToPoint(event.nativeEvent.coordinate);
  }

  function cancelRun() {
    setActiveRun(null);
    resetTrace();
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.replace("MainMap");
  }

  const last = trace[trace.length - 1];
  const currentLocationLabel = activeLocation ? `${activeLocation.latitude.toFixed(6)}, ${activeLocation.longitude.toFixed(6)}` : "--";
  const realLocationLabel = realLocation ? `${realLocation.latitude.toFixed(6)}, ${realLocation.longitude.toFixed(6)}` : "--";
  const simulatedLocationLabel = simulatedLocation ? `${simulatedLocation.latitude.toFixed(6)}, ${simulatedLocation.longitude.toFixed(6)}` : "--";
  const joystickActive = isMovementVectorActive(joystickVector);

  return (
    <View style={styles.screen}>
      {last ? (
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          initialRegion={{ latitude: last.latitude, longitude: last.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
          onPress={handleMapPress}
        >
          <Marker coordinate={{ latitude: last.latitude, longitude: last.longitude }} title={t("map.you")} pinColor={colors.cyan} />
          <Polyline coordinates={trace.map(({ latitude, longitude }) => ({ latitude, longitude }))} strokeColor={colors.lime} strokeWidth={6} />
        </MapView>
      ) : (
        <View style={styles.waiting}>
          <Text style={styles.waitingTitle}>{t("runTracking.findingGpsTitle")}</Text>
          <Text style={styles.waitingCopy}>{t("runTracking.findingGpsBody")}</Text>
        </View>
      )}
      <View style={styles.metrics}>
        <Metric label={t("runTracking.distance")} value={formatDistance(distance)} />
        <Metric label={t("runTracking.duration")} value={formatDuration(elapsed)} />
        <Metric label={t("runTracking.pace")} value={pace} />
      </View>
      <View style={styles.finish}>
        <PrimaryButton label={t("runTracking.stopAndFinish")} variant="rose" loading={finishing} onPress={finish} />
      </View>
      {simulatorAvailable ? (
        <DevGpsOverlay
          expanded={devToolsExpanded}
          activeTab={devOverlayTab}
          setExpanded={setDevToolsExpanded}
          setActiveTab={setDevOverlayTab}
          simulatorEnabled={simulatorEnabled}
          locationSource={locationSource}
          activeRunId={activeRun?.id ? activeRun.id.slice(0, 8) : null}
          currentLocationLabel={currentLocationLabel}
          realLocationLabel={realLocationLabel}
          simulatedLocationLabel={simulatedLocationLabel}
          speedPreset={speedPreset}
          speedMetersPerSecond={speedMetersPerSecond}
          customSpeedInput={customSpeedInput}
          setCustomSpeedInput={setCustomSpeedInput}
          onApplyCustomSpeed={applyCustomSpeed}
          onSelectPreset={setSpeedPreset}
          onToggleSimulator={() => setSimulatorEnabled(!simulatorEnabled)}
          onResetToRealGps={resetToRealGps}
          onCenterMap={centerOnCurrentPosition}
          onCopyCoordinates={() => void copyCurrentCoordinates()}
          onJumpLondon={jumpToLondon}
          onJumpSantiago={jumpToSantiago}
          onRefreshMap={centerOnCurrentPosition}
          onLogTerritories={() => console.log("Run trace", trace)}
          onClearRunCache={resetTrace}
          onClearMapCache={() => undefined}
          poorAccuracyEnabled={poorAccuracyEnabled}
          onTogglePoorAccuracy={() => setPoorAccuracyEnabled(!poorAccuracyEnabled)}
          simulateDeniedEnabled={simulateDeniedEnabled}
          onToggleSimulateDenied={() => setSimulateDeniedEnabled(!simulateDeniedEnabled)}
          joystickHandlers={joystickResponder.panHandlers}
          setJoystickVector={setJoystickVector}
          joystickActive={joystickActive}
          nearestCellLabel="--"
          nearestTrailLabel="--"
          nearestZoneLabel="--"
          targetDistanceLabel="--"
          actionEligibilityLabel="--"
          conquestRadiusLabel="100m"
          zoneProgressLabel="--"
          mapFetchLabel="RUN"
          lastConquestLabel={`${trace.length} pts`}
          gpsValidationLabel={locationSource}
          teamLabel={user?.teamId ?? "--"}
          cityLabel={activeRun?.cityId ?? "--"}
        />
      ) : null}
      <CenterCloseButton label={t("common.cancel")} onPress={cancelRun} bottom={16} />
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  waitingTitle: { color: colors.text, fontSize: 28, fontWeight: "900" },
  waitingCopy: { color: colors.muted, marginTop: 8 },
  metrics: {
    position: "absolute",
    top: 56,
    left: 16,
    right: 16,
    flexDirection: "row",
    gap: 10,
  },
  metric: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: colors.panelSoft,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  metricValue: { color: colors.text, fontSize: 20, fontWeight: "900" },
  metricLabel: { color: colors.muted, fontSize: 12 },
  finish: { position: "absolute", left: 16, right: 16, bottom: 92 },
});
