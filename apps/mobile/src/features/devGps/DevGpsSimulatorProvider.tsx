import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from "react";
import { mobileEnvSchema } from "@rungo/config";
import type { GpsPoint, LocationSource } from "@rungo/types";
import { useGpsAccess } from "../../hooks/useGpsAccess";
import { useAuthStore } from "../../state/authStore";
import {
  advanceSimulatedCoordinates,
  buildGpsPoint,
  DEV_GPS_SPEEDS,
  distanceBetweenPointsMeters,
  isMovementVectorActive,
  isDevGpsSimulatorAvailable,
  LONDON_DEV_JUMP,
  moveSimulatedPointTo,
  resolveLocationSource,
  SANTIAGO_DEV_JUMP,
  snapshotToPoint,
  vectorTowardTarget,
  type LocationPoint,
  type MovementVector,
  type SimulatorSpeedPreset,
} from "./simulatorMath";
import { selectActiveLocation } from "./locationSource";

const mobileEnv = mobileEnvSchema.parse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001",
  EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV ?? "development",
  EXPO_PUBLIC_MAP_PROVIDER: process.env.EXPO_PUBLIC_MAP_PROVIDER ?? "default",
  EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR: process.env.EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR ?? "false",
});

type SimulatedLocationSnapshot = {
  point: LocationPoint;
  timestamp: number;
};

type DevGpsSimulatorContextValue = ReturnType<typeof useDevGpsSimulatorState>;

const DevGpsSimulatorContext = createContext<DevGpsSimulatorContextValue | null>(null);

function useDevGpsSimulatorState() {
  const user = useAuthStore((state) => state.user);
  const gps = useGpsAccess();
  const realPoint = useMemo(() => snapshotToPoint(gps.location), [gps.location]);
  const [simulatorEnabled, setSimulatorEnabled] = useState(false);
  const [speedPreset, setSpeedPreset] = useState<SimulatorSpeedPreset>("walk");
  const [customSpeedMetersPerSecond, setCustomSpeedMetersPerSecond] = useState(3);
  const [joystickVector, setJoystickVector] = useState<MovementVector>({ x: 0, y: 0 });
  const [simulatedLocation, setSimulatedLocation] = useState<SimulatedLocationSnapshot | null>(null);
  const [targetLocation, setTargetLocation] = useState<LocationPoint | null>(null);
  const [poorAccuracyEnabled, setPoorAccuracyEnabled] = useState(false);
  const [simulateDeniedEnabled, setSimulateDeniedEnabled] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastTickRef = useRef<number>(Date.now());
  const simulatorAvailable = isDevGpsSimulatorAvailable(mobileEnv.EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR, Boolean(user?.canUseDevGpsSimulator));
  const speedMetersPerSecond = speedPreset === "custom" ? customSpeedMetersPerSecond : DEV_GPS_SPEEDS[speedPreset];

  const applySimulatedPoint = useCallback(
    (point: LocationPoint) => {
      if (!simulatorAvailable) return null;
      const timestamp = Date.now();
      const nextPoint = moveSimulatedPointTo(simulatedLocation?.point ?? null, point, point.accuracyMeters ?? (poorAccuracyEnabled ? 65 : 6));
      setSimulatedLocation({ point: nextPoint, timestamp });
      setTargetLocation(null);
      setSimulatorEnabled(true);
      return buildGpsPoint(nextPoint, timestamp, "SIMULATED");
    },
    [poorAccuracyEnabled, simulatedLocation?.point, simulatorAvailable],
  );

  const ensureSimulatedLocation = useCallback(() => {
    setSimulatedLocation((current) => {
      if (current) return current;
      if (!realPoint) return current;
      return { point: { ...realPoint }, timestamp: gps.location?.timestamp ?? Date.now() };
    });
  }, [gps.location?.timestamp, realPoint]);

  useEffect(() => {
    if (!simulatorAvailable) {
      setSimulatorEnabled(false);
      setSimulateDeniedEnabled(false);
      setPoorAccuracyEnabled(false);
    }
  }, [simulatorAvailable]);

  useEffect(() => {
    if (simulatorEnabled) ensureSimulatedLocation();
  }, [ensureSimulatedLocation, simulatorEnabled]);

  useEffect(() => {
    if (!simulatorEnabled && realPoint) {
      setSimulatedLocation((current) => current ?? { point: realPoint, timestamp: gps.location?.timestamp ?? Date.now() });
    }
  }, [gps.location?.timestamp, realPoint, simulatorEnabled]);

  useEffect(() => {
    if (!simulatorEnabled || !simulatorAvailable) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      return;
    }
    if (!simulatedLocation || (!isMovementVectorActive(joystickVector) && !targetLocation)) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      return;
    }

    lastTickRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      const now = Date.now();
      const elapsedMs = Math.max(150, now - lastTickRef.current);
      lastTickRef.current = now;
      setSimulatedLocation((current) => {
        if (!current) return current;
        if (!isMovementVectorActive(joystickVector) && targetLocation) {
          const distanceToTarget = distanceBetweenPointsMeters(current.point, targetLocation);
          const travelDistance = speedMetersPerSecond * (elapsedMs / 1000);
          if (distanceToTarget <= Math.max(1.5, travelDistance)) {
            setTargetLocation(null);
            return {
              point: moveSimulatedPointTo(current.point, targetLocation, poorAccuracyEnabled ? 65 : 6),
              timestamp: now,
            };
          }
          return {
            point: advanceSimulatedCoordinates(current.point, vectorTowardTarget(current.point, targetLocation), speedMetersPerSecond, elapsedMs, poorAccuracyEnabled ? 65 : 6),
            timestamp: now,
          };
        }
        return {
          point: advanceSimulatedCoordinates(current.point, joystickVector, speedMetersPerSecond, elapsedMs, poorAccuracyEnabled ? 65 : 6),
          timestamp: now,
        };
      });
    }, 250);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [joystickVector, poorAccuracyEnabled, simulatedLocation, simulatorAvailable, simulatorEnabled, speedMetersPerSecond, targetLocation]);

  const resetToRealGps = useCallback(() => {
    setSimulatorEnabled(false);
    setJoystickVector({ x: 0, y: 0 });
    setTargetLocation(null);
    setSimulatedLocation(realPoint ? { point: realPoint, timestamp: gps.location?.timestamp ?? Date.now() } : null);
  }, [gps.location?.timestamp, realPoint]);

  const jumpTo = useCallback((point: LocationPoint) => {
    applySimulatedPoint(point);
  }, [applySimulatedPoint]);

  const currentLocationSource: LocationSource = resolveLocationSource(simulatorEnabled, simulatorAvailable);
  const currentLocation = selectActiveLocation({
    simulatorEnabled: currentLocationSource === "SIMULATED",
    simulatedLocation: simulatedLocation?.point ?? null,
    realLocation: realPoint,
  });
  const currentTimestamp = currentLocationSource === "SIMULATED" ? simulatedLocation?.timestamp ?? null : gps.location?.timestamp ?? null;
  const currentGpsPoint: GpsPoint | null = currentLocation && currentTimestamp ? buildGpsPoint(currentLocation, currentTimestamp, currentLocationSource) : null;

  return {
    ...gps,
    simulatorAvailable,
    simulatorEnabled: simulatorEnabled && simulatorAvailable,
    setSimulatorEnabled: (enabled: boolean) => {
      if (!simulatorAvailable) return;
      setSimulatorEnabled(enabled);
      if (enabled) ensureSimulatedLocation();
      if (!enabled) {
        setJoystickVector({ x: 0, y: 0 });
        setTargetLocation(null);
      }
    },
    speedPreset,
    setSpeedPreset,
    customSpeedMetersPerSecond,
    setCustomSpeedMetersPerSecond,
    speedMetersPerSecond,
    joystickVector,
    setJoystickVector: (vector: MovementVector) => {
      if (isMovementVectorActive(vector)) setTargetLocation(null);
      setJoystickVector(vector);
    },
    poorAccuracyEnabled,
    setPoorAccuracyEnabled,
    simulateDeniedEnabled,
    setSimulateDeniedEnabled,
    resetToRealGps,
    jumpToLondon: () => jumpTo(LONDON_DEV_JUMP),
    jumpToSantiago: () => jumpTo(SANTIAGO_DEV_JUMP),
    moveToPoint: (point: LocationPoint) => {
      if (!simulatorAvailable) return null;
      ensureSimulatedLocation();
      setSimulatorEnabled(true);
      setJoystickVector({ x: 0, y: 0 });
      setTargetLocation(point);
      return null;
    },
    targetLocation,
    activeLocation: currentLocation,
    activeGpsPoint: currentGpsPoint,
    locationSource: currentLocationSource,
    location: currentLocation,
    locationTimestamp: currentTimestamp,
    currentGpsPoint,
    realLocation: realPoint,
    simulatedLocation: simulatedLocation?.point ?? null,
    hasGpsPermission: !simulateDeniedEnabled && gps.hasGpsPermission,
    permissionDenied: simulateDeniedEnabled || (gps.permission ? gps.permission.status !== "granted" : false),
    locationError: simulateDeniedEnabled ? new Error("simulated_gps_denied") : gps.locationError,
  };
}

export function DevGpsSimulatorProvider({ children }: PropsWithChildren) {
  const value = useDevGpsSimulatorState();
  return <DevGpsSimulatorContext.Provider value={value}>{children}</DevGpsSimulatorContext.Provider>;
}

export function useLocationSource() {
  const context = useContext(DevGpsSimulatorContext);
  if (!context) throw new Error("useLocationSource must be used within DevGpsSimulatorProvider");
  return context;
}
