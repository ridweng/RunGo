import { useEffect, useMemo, useState } from "react";
import type React from "react";
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import type { HealthPermissionStatus, HealthProviderId } from "@rungo/shared";
import { Activity, HeartPulse, RefreshCw, ShieldCheck, Watch } from "lucide-react-native";
import { api } from "../../services/api";
import { createHealthProvider } from "../../infrastructure/health";
import { getHealthPreferences, setHealthPreferences } from "../../infrastructure/health/healthPreferences";
import { colors } from "../../theme/colors";
import { GlassCard } from "../GlassCard";
import { PrimaryButton } from "../PrimaryButton";

export function HealthDevicesSection() {
  const provider = useMemo(() => createHealthProvider(), []);
  const capabilities = provider.getCapabilities();
  const [status, setStatus] = useState<HealthPermissionStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const healthStatus = useQuery({ queryKey: ["health-status"], queryFn: api.healthStatus });
  const activeConnection = healthStatus.data?.connections.find((connection) => connection.provider === capabilities.provider);

  async function refreshStatus() {
    setStatus(await provider.getPermissionStatus());
  }

  useEffect(() => {
    void refreshStatus();
  }, []);

  async function connect() {
    setBusy(true);
    try {
      const next = await provider.requestPermissions({ read: true, write: true });
      await api.connectHealth({
        provider: capabilities.provider,
        platform: capabilities.platform,
        permissionsGranted: next.state === "granted" || next.state === "partial",
        importEnabled: next.importEnabled,
        exportEnabled: next.exportEnabled,
      });
      setStatus(next);
      await healthStatus.refetch();
    } catch (error) {
      Alert.alert("Health connection failed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    try {
      await provider.disconnect();
      await api.disconnectHealth(capabilities.provider);
      await refreshStatus();
      await healthStatus.refetch();
    } catch (error) {
      Alert.alert("Disconnect failed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleSync(key: "importEnabled" | "exportEnabled", value: boolean) {
    const preferences = await getHealthPreferences();
    const next = { ...preferences, provider: capabilities.provider as HealthProviderId, [key]: value };
    await setHealthPreferences(next);
    await api.syncHealth(capabilities.provider, { importEnabled: next.importEnabled, exportEnabled: next.exportEnabled });
    await refreshStatus();
    await healthStatus.refetch();
  }

  async function manualSync() {
    setBusy(true);
    try {
      const result = await provider.importWorkouts(status?.lastSyncAt ?? undefined);
      await api.syncHealth(capabilities.provider);
      Alert.alert("Health sync complete", `Imported ${result.imported.length} workout(s). Skipped ${result.skippedDuplicates} duplicate(s).`);
      await refreshStatus();
      await healthStatus.refetch();
    } catch (error) {
      Alert.alert("Sync failed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  const connected = Boolean(activeConnection?.permissionsGranted || status?.state === "granted");
  const availability = status?.state === "unavailable" ? "Unavailable" : connected ? "Connected" : "Not connected";

  return (
    <GlassCard style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Watch color={colors.lime} size={22} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.heading}>Health & Devices</Text>
          <Text style={styles.copy}>
            {Platform.OS === "ios" ? "Apple Health and Apple Watch workouts" : Platform.OS === "android" ? "Health Connect, Wear OS, Galaxy Watch, and Pixel Watch data" : "Health sync is unavailable here"}
          </Text>
        </View>
      </View>

      <View style={styles.statusRow}>
        <Text style={styles.statusLabel}>{capabilities.displayName}</Text>
        <Text style={[styles.statusValue, connected && { color: colors.lime }]}>{availability}</Text>
      </View>

      <View style={styles.metricGrid}>
        <Metric icon={<Activity color={colors.cyan} size={17} />} label="Workouts" />
        <Metric icon={<HeartPulse color={colors.rose} size={17} />} label="Heart rate" />
        <Metric icon={<ShieldCheck color={colors.lime} size={17} />} label="Private sync" />
      </View>

      <Text style={styles.privacy}>
        RunGo asks before reading or writing health data. Only summary metrics needed for run history, territory context, and duplicate prevention are stored.
      </Text>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Import workouts</Text>
        <Switch value={Boolean(status?.importEnabled)} onValueChange={(value) => void toggleSync("importEnabled", value)} disabled={!connected || busy} />
      </View>
      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Export completed runs</Text>
        <Switch value={Boolean(status?.exportEnabled)} onValueChange={(value) => void toggleSync("exportEnabled", value)} disabled={!connected || busy} />
      </View>

      <Text style={styles.lastSync}>Last sync: {activeConnection?.lastSyncAt ? new Date(activeConnection.lastSyncAt).toLocaleString() : status?.lastSyncAt ? new Date(status.lastSyncAt).toLocaleString() : "Never"}</Text>

      {connected ? (
        <View style={{ gap: 10 }}>
          <PrimaryButton label="Manual health sync" variant="cyan" loading={busy} onPress={manualSync} />
          <Pressable onPress={disconnect} disabled={busy} style={styles.disconnect}>
            <Text style={styles.disconnectText}>Disconnect health provider</Text>
          </Pressable>
        </View>
      ) : (
        <PrimaryButton label="Connect health provider" loading={busy} onPress={connect} />
      )}

      <View style={styles.syncNote}>
        <RefreshCw color={colors.muted} size={14} />
        <Text style={styles.syncNoteText}>Garmin, Fitbit, Strava, Polar, Suunto, Coros, and Wahoo are modeled as future provider adapters.</Text>
      </View>
    </GlassCard>
  );
}

function Metric({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={styles.metric}>
      {icon}
      <Text style={styles.metricText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 18, gap: 14 },
  header: { flexDirection: "row", gap: 12, alignItems: "center" },
  iconBox: { width: 44, height: 44, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(185,242,39,0.12)" },
  heading: { color: colors.text, fontSize: 20, fontWeight: "900" },
  copy: { color: colors.muted, marginTop: 3, lineHeight: 19 },
  statusRow: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: colors.border, paddingTop: 14 },
  statusLabel: { color: colors.text, fontWeight: "800" },
  statusValue: { color: colors.muted, fontWeight: "800" },
  metricGrid: { flexDirection: "row", gap: 8 },
  metric: { flex: 1, minHeight: 54, borderRadius: 8, backgroundColor: "rgba(8,10,15,0.55)", alignItems: "center", justifyContent: "center", gap: 4 },
  metricText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  privacy: { color: colors.muted, lineHeight: 20, fontSize: 13 },
  toggleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  toggleLabel: { color: colors.text, fontWeight: "800" },
  lastSync: { color: colors.muted, fontSize: 12 },
  disconnect: { alignItems: "center", paddingVertical: 8 },
  disconnectText: { color: colors.rose, fontWeight: "800" },
  syncNote: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  syncNoteText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 17 },
});
