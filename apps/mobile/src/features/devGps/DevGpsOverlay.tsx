import type { ReactNode } from "react";
import { ScrollView, Pressable, StyleSheet, Text, TextInput, View, type GestureResponderHandlers } from "react-native";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, Navigation, NotebookPen, MapPinned, ShieldAlert, ChevronDown, ChevronUp, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { colors } from "../../theme/colors";
import { getDevOverlayStatus, resolveDevOverlayPanels, type DevOverlayTab } from "./devOverlay";
import type { MovementVector, SimulatorSpeedPreset } from "./simulatorMath";

const speedPresetLabels = {
  walk: "map.devGpsWalk",
  jog: "map.devGpsJog",
  run: "map.devGpsRun",
  custom: "map.devGpsCustom",
} satisfies Record<SimulatorSpeedPreset, string>;

type DevGpsOverlayProps = {
  expanded: boolean;
  activeTab: DevOverlayTab;
  setExpanded: (value: boolean) => void;
  setActiveTab: (value: DevOverlayTab) => void;
  simulatorEnabled: boolean;
  locationSource: "REAL" | "SIMULATED";
  activeRunId?: string | null;
  currentLocationLabel: string;
  realLocationLabel: string;
  simulatedLocationLabel: string;
  speedPreset: SimulatorSpeedPreset;
  speedMetersPerSecond: number;
  customSpeedInput: string;
  setCustomSpeedInput: (value: string) => void;
  onApplyCustomSpeed: () => void;
  onSelectPreset: (value: SimulatorSpeedPreset) => void;
  onToggleSimulator: () => void;
  onResetToRealGps: () => void;
  onCenterMap: () => void;
  onCopyCoordinates: () => void;
  onJumpLondon: () => void;
  onJumpSantiago: () => void;
  onRefreshMap: () => void;
  onLogTerritories: () => void;
  onClearRunCache: () => void;
  onClearMapCache: () => void;
  poorAccuracyEnabled: boolean;
  onTogglePoorAccuracy: () => void;
  simulateDeniedEnabled: boolean;
  onToggleSimulateDenied: () => void;
  joystickHandlers: GestureResponderHandlers;
  setJoystickVector: (value: MovementVector) => void;
  joystickActive: boolean;
  nearestCellLabel: string;
  nearestTrailLabel: string;
  nearestZoneLabel: string;
  targetDistanceLabel: string;
  actionEligibilityLabel: string;
  conquestRadiusLabel: string;
  zoneProgressLabel: string;
  mapFetchLabel: string;
  lastConquestLabel: string;
  gpsValidationLabel: string;
  teamLabel: string;
  cityLabel: string;
};

export function DevGpsOverlay({
  expanded,
  activeTab,
  setExpanded,
  setActiveTab,
  simulatorEnabled,
  locationSource,
  activeRunId,
  currentLocationLabel,
  realLocationLabel,
  simulatedLocationLabel,
  speedPreset,
  speedMetersPerSecond,
  customSpeedInput,
  setCustomSpeedInput,
  onApplyCustomSpeed,
  onSelectPreset,
  onToggleSimulator,
  onResetToRealGps,
  onCenterMap,
  onCopyCoordinates,
  onJumpLondon,
  onJumpSantiago,
  onRefreshMap,
  onLogTerritories,
  onClearRunCache,
  onClearMapCache,
  poorAccuracyEnabled,
  onTogglePoorAccuracy,
  simulateDeniedEnabled,
  onToggleSimulateDenied,
  joystickHandlers,
  setJoystickVector,
  joystickActive,
  nearestCellLabel,
  nearestTrailLabel,
  nearestZoneLabel,
  targetDistanceLabel,
  actionEligibilityLabel,
  conquestRadiusLabel,
  zoneProgressLabel,
  mapFetchLabel,
  lastConquestLabel,
  gpsValidationLabel,
  teamLabel,
  cityLabel,
}: DevGpsOverlayProps) {
  const { t } = useTranslation();
  const status = getDevOverlayStatus(locationSource);
  const panels = resolveDevOverlayPanels(expanded, activeTab);

  return (
    <>
      <Pressable
        style={[styles.fab, simulatorEnabled && styles.fabActive]}
        onPress={() => setExpanded(!expanded)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View>
          <Text style={[styles.fabLabel, simulatorEnabled && styles.fabLabelActive]}>{t("map.devOverlayButton")}</Text>
          <Text style={[styles.fabStatus, simulatorEnabled && styles.fabStatusActive]}>{status}</Text>
        </View>
        {expanded ? <ChevronDown color={simulatorEnabled ? colors.ink : colors.cyan} size={16} /> : <ChevronUp color={simulatorEnabled ? colors.ink : colors.cyan} size={16} />}
      </Pressable>
      {panels.expanded ? (
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.titleRow}>
              <View style={styles.titleCopy}>
                <Text style={styles.sheetTitle}>{t("map.devGpsTitle")}</Text>
                <Text style={styles.sheetMeta}>
                  {t("map.devGpsSource")}: {status}
                  {activeRunId ? `  |  ${t("map.devGpsRunId")}: ${activeRunId}` : ""}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t("common.close")} hitSlop={8} onPress={() => setExpanded(false)} style={styles.closeButton}>
                <X color={colors.text} size={18} />
              </Pressable>
            </View>
            <View style={styles.tabRow}>
              <TabButton icon={<Navigation color={activeTab === "GPS" ? colors.ink : colors.cyan} size={14} />} label={t("map.devOverlayGpsTab")} active={activeTab === "GPS"} onPress={() => setActiveTab("GPS")} />
              <TabButton icon={<NotebookPen color={activeTab === "DEBUG" ? colors.ink : colors.lime} size={14} />} label={t("map.devOverlayDebugTab")} active={activeTab === "DEBUG"} activeColor={colors.lime} onPress={() => setActiveTab("DEBUG")} />
            </View>
          </View>
          <ScrollView contentContainerStyle={styles.sheetScrollContent} scrollEnabled={!joystickActive} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {panels.showGpsPanel ? (
              <>
                <InfoCard title={t("map.devGpsSimulatorSection")} compact>
                  <InfoRow label={t("map.devGpsSimulator")} value={simulatorEnabled ? t("map.devGpsEnabledState") : t("map.devGpsDisabledState")} />
                  <InfoRow label={t("map.devGpsSource")} value={locationSource} />
                  <InfoRow label={t("map.devGpsCurrentCoords")} value={currentLocationLabel} />
                  <InfoRow label={t("map.devGpsRealCoords")} value={realLocationLabel} />
                  <InfoRow label={t("map.devGpsSimCoords")} value={simulatedLocationLabel} />
                </InfoCard>
                <InfoCard title={t("map.devGpsSpeedSection")} compact>
                  <InfoRow label={t("map.devGpsSelectedSpeed")} value={`${t(speedPresetLabels[speedPreset])} · ${speedMetersPerSecond.toFixed(1)} m/s`} />
                  <View style={styles.speedRow}>
                    {(["walk", "jog", "run", "custom"] as const).map((preset) => (
                      <Pressable key={preset} style={[styles.speedChip, speedPreset === preset && styles.speedChipActive]} onPress={() => onSelectPreset(preset)}>
                        <Text style={[styles.speedChipLabel, speedPreset === preset && styles.speedChipLabelActive]}>{t(speedPresetLabels[preset])}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.customRow}>
                    <TextInput
                      value={customSpeedInput}
                      onChangeText={setCustomSpeedInput}
                      onEndEditing={onApplyCustomSpeed}
                      keyboardType="decimal-pad"
                      placeholder={t("map.devGpsCustomPlaceholder")}
                      placeholderTextColor={colors.muted}
                      style={styles.customInput}
                    />
                    <ActionButton label={t("map.devGpsApplyCustom")} onPress={onApplyCustomSpeed} />
                  </View>
                </InfoCard>
                <InfoCard title={t("map.devGpsDirectionSection")} compact>
                  <Text style={styles.helperCopy}>{t("map.devGpsDirectionHint")}</Text>
                  <View collapsable={false} style={styles.joystick} {...joystickHandlers}>
                    <View style={[styles.joystickKnob, joystickActive && styles.joystickKnobActive]}>
                      <Crosshair color={colors.ink} size={18} />
                    </View>
                  </View>
                  <View style={styles.dpad}>
                    <View style={styles.dpadSpacer} />
                    <DirectionButton icon={<ArrowUp color={colors.ink} size={16} />} onPressIn={() => setJoystickVector({ x: 0, y: 1 })} onPressOut={() => setJoystickVector({ x: 0, y: 0 })} />
                    <View style={styles.dpadSpacer} />
                    <DirectionButton icon={<ArrowLeft color={colors.ink} size={16} />} onPressIn={() => setJoystickVector({ x: -1, y: 0 })} onPressOut={() => setJoystickVector({ x: 0, y: 0 })} />
                    <DirectionButton icon={<Crosshair color={colors.ink} size={14} />} onPressIn={() => setJoystickVector({ x: 0, y: 0 })} onPressOut={() => setJoystickVector({ x: 0, y: 0 })} />
                    <DirectionButton icon={<ArrowRight color={colors.ink} size={16} />} onPressIn={() => setJoystickVector({ x: 1, y: 0 })} onPressOut={() => setJoystickVector({ x: 0, y: 0 })} />
                    <View style={styles.dpadSpacer} />
                    <DirectionButton icon={<ArrowDown color={colors.ink} size={16} />} onPressIn={() => setJoystickVector({ x: 0, y: -1 })} onPressOut={() => setJoystickVector({ x: 0, y: 0 })} />
                    <View style={styles.dpadSpacer} />
                  </View>
                </InfoCard>
                <InfoCard title={t("map.devGpsActionsSection")} compact>
                  <View style={styles.actionGrid}>
                    <ActionButton label={simulatorEnabled ? t("map.devGpsDisable") : t("map.devGpsEnable")} onPress={onToggleSimulator} />
                    <ActionButton label={t("map.devGpsReset")} onPress={onResetToRealGps} />
                    <ActionButton label={t("map.devGpsCenter")} onPress={onCenterMap} />
                    <ActionButton label={t("map.devGpsCopy")} onPress={onCopyCoordinates} />
                    <ActionButton label={t("map.devGpsJumpLondon")} onPress={onJumpLondon} />
                    <ActionButton label={t("map.devGpsJumpSantiago")} onPress={onJumpSantiago} />
                  </View>
                  <Text style={styles.helperCopy}>{t("map.devGpsTapHint")}</Text>
                </InfoCard>
              </>
            ) : null}
            {panels.showDebugPanel ? (
              <>
                <InfoCard title={t("map.debugSummaryCard")} compact>
                  <InfoRow label={t("map.debugNearestCell")} value={nearestCellLabel} />
                  <InfoRow label={t("map.debugNearestTrail")} value={nearestTrailLabel} />
                  <InfoRow label={t("map.debugNearestZone")} value={nearestZoneLabel} />
                  <InfoRow label={t("map.debugDistance")} value={targetDistanceLabel} />
                  <InfoRow label={t("map.debugActions")} value={actionEligibilityLabel} />
                  <InfoRow label={t("map.debugRadius")} value={conquestRadiusLabel} />
                  <InfoRow label={t("map.debugProgress")} value={zoneProgressLabel} />
                </InfoCard>
                <InfoCard title={t("map.debugSystemCard")} compact>
                  <InfoRow label={t("map.debugFetch")} value={mapFetchLabel} />
                  <InfoRow label={t("map.debugSummary")} value={lastConquestLabel} />
                  <InfoRow label={t("map.debugValidation")} value={gpsValidationLabel} />
                  <InfoRow label={t("map.debugTeam")} value={teamLabel} />
                  <InfoRow label={t("map.debugCity")} value={cityLabel} />
                </InfoCard>
                <InfoCard title={t("map.debugActionsCard")} compact>
                  <View style={styles.actionGrid}>
                    <ActionButton label={t("map.debugRefresh")} icon={<MapPinned color={colors.text} size={14} />} onPress={onRefreshMap} />
                    <ActionButton label={t("map.debugLogTerritories")} onPress={onLogTerritories} />
                    <ActionButton label={t("map.debugClearRunCache")} onPress={onClearRunCache} />
                    <ActionButton label={t("map.debugClearMapCache")} onPress={onClearMapCache} />
                    <ActionButton label={t("map.debugPoorAccuracy")} active={poorAccuracyEnabled} activeColor={colors.orange} onPress={onTogglePoorAccuracy} />
                    <ActionButton label={t("map.debugGpsDenied")} icon={<ShieldAlert color={colors.text} size={14} />} active={simulateDeniedEnabled} activeColor={colors.rose} onPress={onToggleSimulateDenied} />
                  </View>
                </InfoCard>
              </>
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </>
  );
}

function TabButton({
  active,
  label,
  onPress,
  icon,
  activeColor = colors.cyan,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
  icon: ReactNode;
  activeColor?: string;
}) {
  return (
    <Pressable style={[styles.tabButton, active && { backgroundColor: activeColor, borderColor: activeColor }]} onPress={onPress}>
      {icon}
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function ActionButton({
  label,
  onPress,
  active = false,
  icon,
  activeColor = colors.lime,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
  icon?: ReactNode;
  activeColor?: string;
}) {
  return (
    <Pressable style={[styles.actionButton, active && { backgroundColor: activeColor, borderColor: activeColor }]} onPress={onPress}>
      {icon}
      <Text style={[styles.actionLabel, active && styles.actionLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function DirectionButton({ icon, onPressIn, onPressOut }: { icon: ReactNode; onPressIn: () => void; onPressOut: () => void }) {
  return (
    <Pressable
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onLongPress={onPressIn}
      delayLongPress={80}
      style={({ pressed }) => [styles.directionButton, pressed && styles.directionButtonPressed]}
    >
      {icon}
    </Pressable>
  );
}

function InfoCard({ title, children, compact = false }: { title: string; children: ReactNode; compact?: boolean }) {
  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 16,
    bottom: 208,
    minHeight: 44,
    minWidth: 82,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  fabActive: {
    backgroundColor: colors.lime,
    borderColor: colors.lime,
  },
  fabLabel: { color: colors.cyan, fontSize: 12, fontWeight: "900" },
  fabLabelActive: { color: colors.ink },
  fabStatus: { color: colors.text, fontSize: 10, fontWeight: "800", marginTop: 1 },
  fabStatusActive: { color: colors.ink },
  sheet: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 96,
    maxHeight: 360,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(5, 7, 18, 0.97)",
    overflow: "hidden",
  },
  sheetHeader: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  titleCopy: { flex: 1 },
  sheetTitle: { color: colors.text, fontSize: 16, fontWeight: "900" },
  sheetMeta: { color: colors.muted, fontSize: 11, marginTop: 3 },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
    alignItems: "center",
    justifyContent: "center",
  },
  tabRow: { flexDirection: "row", gap: 8 },
  tabButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
  },
  tabLabel: { color: colors.text, fontSize: 12, fontWeight: "800" },
  tabLabelActive: { color: colors.ink },
  sheetScrollContent: { padding: 12, gap: 10 },
  card: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    padding: 12,
    gap: 8,
  },
  cardCompact: { paddingVertical: 10 },
  cardTitle: { color: colors.text, fontSize: 13, fontWeight: "900" },
  infoRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  infoLabel: { flex: 1, color: colors.muted, fontSize: 11, lineHeight: 16 },
  infoValue: { flex: 1, color: colors.text, fontSize: 11, fontWeight: "700", lineHeight: 16, textAlign: "right" },
  speedRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  speedChip: {
    minWidth: 64,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glass,
  },
  speedChipActive: {
    backgroundColor: colors.lime,
    borderColor: colors.lime,
  },
  speedChipLabel: { color: colors.text, fontSize: 11, fontWeight: "800" },
  speedChipLabelActive: { color: colors.ink },
  customRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  customInput: {
    flex: 1,
    minHeight: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
    color: colors.text,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  helperCopy: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  joystick: {
    height: 112,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
    alignItems: "center",
    justifyContent: "center",
  },
  joystickKnob: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  joystickKnobActive: {
    backgroundColor: colors.cyan,
  },
  dpad: {
    alignSelf: "center",
    width: 132,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  dpadSpacer: {
    width: 40,
    height: 40,
  },
  directionButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  directionButtonPressed: {
    backgroundColor: colors.cyan,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionButton: {
    minHeight: 34,
    minWidth: "47%",
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  actionLabel: { color: colors.text, fontSize: 11, fontWeight: "800" },
  actionLabelActive: { color: colors.ink },
});
