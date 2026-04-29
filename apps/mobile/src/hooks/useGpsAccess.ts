import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking } from "react-native";
import * as Location from "expo-location";

export type GpsLocationSnapshot = {
  coords: Location.LocationObjectCoords;
  timestamp: number;
};

export function useGpsAccess() {
  const [permission, setPermission] = useState<Location.LocationPermissionResponse | null>(null);
  const [location, setLocation] = useState<GpsLocationSnapshot | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [permissionLoading, setPermissionLoading] = useState(true);
  const [locationError, setLocationError] = useState<Error | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const initialPromptedRef = useRef(false);

  const stopWatching = useCallback(() => {
    watchRef.current?.remove();
    watchRef.current = null;
  }, []);

  const loadLocation = useCallback(async () => {
    stopWatching();
    setLocationError(null);
    setLocationLoading(true);

    let cancelled = false;
    let hasLastKnown = false;

    try {
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (cancelled) return;
      if (lastKnown?.coords) {
        hasLastKnown = true;
        setLocation({ coords: lastKnown.coords, timestamp: lastKnown.timestamp });
      }

      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (cancelled) return;
      setLocation({ coords: current.coords, timestamp: current.timestamp });

      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 10,
        },
        (next) => setLocation({ coords: next.coords, timestamp: next.timestamp }),
      );
    } catch (error) {
      if (cancelled) return;
      if (!hasLastKnown) setLocation(null);
      setLocationError(error instanceof Error ? error : new Error("location_unavailable"));
    } finally {
      if (!cancelled) setLocationLoading(false);
    }

    return () => {
      cancelled = true;
      stopWatching();
    };
  }, [stopWatching]);

  const refreshPermission = useCallback(
    async (promptIfUndetermined = false) => {
      setPermissionLoading(true);
      try {
        const current = await Location.getForegroundPermissionsAsync();
        if (current.status === "undetermined" && promptIfUndetermined && !initialPromptedRef.current) {
          initialPromptedRef.current = true;
          const requested = await Location.requestForegroundPermissionsAsync();
          setPermission(requested);
          return requested;
        }
        setPermission(current);
        return current;
      } finally {
        setPermissionLoading(false);
      }
    },
    [],
  );

  const requestPermission = useCallback(async () => {
    initialPromptedRef.current = true;
    setPermissionLoading(true);
    try {
      const requested = await Location.requestForegroundPermissionsAsync();
      setPermission(requested);
      return requested;
    } finally {
      setPermissionLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPermission(true);
  }, [refreshPermission]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshPermission(false);
    });
    return () => subscription.remove();
  }, [refreshPermission]);

  useEffect(() => {
    if (permission?.status === "granted") {
      let cancelled = false;
      void (async () => {
        const cleanup = await loadLocation();
        if (cancelled) cleanup?.();
      })();
      return () => {
        cancelled = true;
        stopWatching();
      };
    }

    stopWatching();
    setLocation(null);
    setLocationLoading(false);
    return undefined;
  }, [loadLocation, permission?.status, stopWatching]);

  const openLocationSettings = useCallback(async () => {
    try {
      await Linking.openSettings();
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    permission,
    permissionLoading,
    location,
    locationLoading,
    locationError,
    requestPermission,
    refreshPermission,
    openLocationSettings,
    hasGpsPermission: permission?.status === "granted",
    canAskAgain: permission?.canAskAgain ?? true,
  };
}
