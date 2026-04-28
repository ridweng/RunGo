import { useEffect, useMemo, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import * as Location from "expo-location";
import MapView, { Polyline } from "react-native-maps";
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

export function RunTrackingScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "RunTracking">) {
  const { t } = useTranslation();
  const activeRun = useRunStore((state) => state.activeRun);
  const trace = useRunStore((state) => state.trace);
  const addPoint = useRunStore((state) => state.addPoint);
  const setSummary = useRunStore((state) => state.setSummary);
  const setActiveRun = useRunStore((state) => state.setActiveRun);
  const resetTrace = useRunStore((state) => state.resetTrace);
  const [elapsed, setElapsed] = useState(0);
  const [finishing, setFinishing] = useState(false);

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
    let subscription: Location.LocationSubscription | null = null;
    async function watch() {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(t("alerts.locationRequired"), t("alerts.locationPermissionNeeded"));
        return;
      }
      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Highest,
          distanceInterval: 8,
          timeInterval: 4000,
        },
        (location) => {
          const point = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            timestamp: new Date(location.timestamp).toISOString(),
          };
          addPoint({
            ...point,
            ...(location.coords.accuracy != null ? { accuracyMeters: location.coords.accuracy } : {}),
            ...(location.coords.altitude != null ? { altitudeMeters: location.coords.altitude } : {}),
            ...(location.coords.speed != null ? { speedMetersPerSecond: location.coords.speed } : {}),
          });
        },
      );
    }
    void watch();
    return () => subscription?.remove();
  }, [addPoint]);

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
      const summary = await api.finishRun(activeRun.id, trace);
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
      setActiveRun(null);
      resetTrace();
      navigation.replace("RunSummary");
    } catch (error) {
      Alert.alert(t("alerts.finishFailed"), error instanceof Error ? error.message : t("common.tryAgain"));
    } finally {
      setFinishing(false);
    }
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

  return (
    <View style={styles.screen}>
      {last ? (
        <MapView
          style={StyleSheet.absoluteFillObject}
          initialRegion={{ latitude: last.latitude, longitude: last.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
        >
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
