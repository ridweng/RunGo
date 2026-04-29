import type { AuthResponseDto, CityDto, CityLeaderboardEntryDto, ConquestDto, HealthConnectionDto, HealthStatusDto, HealthSyncLogDto, MapStateDto, RegistrationResponseDto, RunDto, RunFinishResponseDto, TeamInviteDto, TeamLeaderboardDto, TerritoryDto, TrailDto } from "@rungo/types";
import type { HealthProviderId } from "@rungo/shared";
import { mobileEnvSchema } from "@rungo/config";
import { tokenStorage } from "./tokenStorage";

const mobileEnv = mobileEnvSchema.parse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001",
  EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV ?? "development",
  EXPO_PUBLIC_MAP_PROVIDER: process.env.EXPO_PUBLIC_MAP_PROVIDER ?? "default",
  EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR: process.env.EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR ?? "false",
});

const API_URL = mobileEnv.EXPO_PUBLIC_API_URL;
const API_TIMEOUT_MS = 8_000;

function debugLog(event: string, data?: Record<string, unknown>) {
  if (!__DEV__) return;
  console.log(
    `[RunGo API] ${event}`,
    JSON.stringify({
      apiUrl: API_URL,
      ...(data ?? {}),
    }),
  );
}

function buildTimeoutSignal(existingSignal?: AbortSignal) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  if (existingSignal) {
    if (existingSignal.aborted) controller.abort();
    else existingSignal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timeout),
  };
}

function toNetworkError(error: unknown) {
  if (error instanceof Error && error.name === "AbortError") {
    return new Error(`Timed out reaching API at ${API_URL}`);
  }
  if (error instanceof Error && error.message.toLowerCase().includes("network request failed")) {
    return new Error(`Could not reach API at ${API_URL}`);
  }
  return error;
}

async function refreshToken() {
  const storedRefreshToken = await tokenStorage.getRefreshToken();
  if (!storedRefreshToken) throw new Error("Missing refresh token");
  debugLog("refresh:start");

  const { signal, cleanup } = buildTimeoutSignal();
  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: storedRefreshToken }),
      signal,
    });
  } catch (error) {
    debugLog("refresh:error", { message: error instanceof Error ? error.message : "unknown" });
    throw toNetworkError(error);
  } finally {
    cleanup();
  }
  debugLog("refresh:response", { status: response.status });
  if (!response.ok) throw new Error("Session expired");
  const data = (await response.json()) as AuthResponseDto;
  await tokenStorage.set(data.accessToken, data.refreshToken);
  debugLog("refresh:success");
  return data.accessToken;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  const token = await tokenStorage.getAccessToken();
  const storedRefreshToken = retry ? await tokenStorage.getRefreshToken() : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  debugLog("request:start", { path, method: options.method ?? "GET", hasAccessToken: Boolean(token), hasRefreshToken: Boolean(storedRefreshToken), retry });

  const { signal, cleanup } = buildTimeoutSignal(options.signal ?? undefined);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers, signal });
  } catch (error) {
    debugLog("request:error", { path, method: options.method ?? "GET", message: error instanceof Error ? error.message : "unknown" });
    throw toNetworkError(error);
  } finally {
    cleanup();
  }
  debugLog("request:response", { path, method: options.method ?? "GET", status: response.status });
  if (response.status === 401 && retry && storedRefreshToken) {
    debugLog("request:refresh", { path });
    await refreshToken();
    return apiRequest<T>(path, options, false);
  }
  if (!response.ok) {
    const error = await response.json().catch(async () => {
      const body = await response.text().catch(() => "");
      return { message: body.includes("Cannot GET") ? "Verification check endpoint was not found. Rebuild and restart the API container." : "Request failed" };
    });
    const message = Array.isArray(error.message) ? error.message.join(" ") : error.message;
    if (typeof message === "string" && message.includes("Cannot GET")) {
      throw new Error("Verification check endpoint was not found. Rebuild and restart the API container.");
    }
    debugLog("request:failed", { path, method: options.method ?? "GET", status: response.status, message });
    throw new Error(message ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export type UpdateMeInput = Partial<{ username: string; teamId: string; languagePreference: "en" | "es" }>;

export const api = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponseDto>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }, false),
  register: (input: { name: string; email: string; password: string; confirmPassword: string; country: string; city: string }) =>
    apiRequest<RegistrationResponseDto>("/auth/register", { method: "POST", body: JSON.stringify(input) }, false),
  resendVerificationEmail: (email: string) =>
    apiRequest<{ ok: true }>("/auth/resend-verification-email", { method: "POST", body: JSON.stringify({ email }) }, false),
  emailVerificationStatus: (email: string) =>
    apiRequest<{ verified: boolean }>(`/auth/email-verification-status?email=${encodeURIComponent(email)}`, { method: "GET" }, false),
  logout: async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    await apiRequest<{ ok: true }>("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) }, false);
  },
  me: () => apiRequest<AuthResponseDto["user"]>("/auth/me"),
  cities: () => apiRequest<CityDto[]>("/cities"),
  trails: (cityId: string) => apiRequest<TrailDto[]>(`/cities/${cityId}/trails`),
  territories: (cityId: string) => apiRequest<TerritoryDto[]>(`/cities/${cityId}/territories`),
  mapState: (input: { cityId?: string; lat: number; lng: number; radius?: number }) => {
    const params = new URLSearchParams({ lat: String(input.lat), lng: String(input.lng) });
    if (input.cityId) params.set("cityId", input.cityId);
    if (input.radius) params.set("radius", String(input.radius));
    return apiRequest<MapStateDto>(`/map/state?${params.toString()}`);
  },
  cityLeaderboard: (cityId: string) => apiRequest<CityLeaderboardEntryDto[]>(`/leaderboards/city/${cityId}`),
  teams: () => apiRequest<TeamLeaderboardDto[]>("/teams/leaderboard"),
  sendTeamInvite: (email: string) => apiRequest<TeamInviteDto>("/teams/invites", { method: "POST", body: JSON.stringify({ email }) }),
  sentTeamInvites: () => apiRequest<TeamInviteDto[]>("/teams/invites/sent"),
  receivedTeamInvites: () => apiRequest<TeamInviteDto[]>("/teams/invites/received"),
  acceptTeamInvite: (id: string) => apiRequest<TeamInviteDto>(`/teams/invites/${id}/accept`, { method: "POST" }),
  declineTeamInvite: (id: string) => apiRequest<TeamInviteDto>(`/teams/invites/${id}/decline`, { method: "POST" }),
  startRun: (cityId: string) => apiRequest<RunDto>("/runs/start", { method: "POST", body: JSON.stringify({ cityId }) }),
  finishRun: (runId: string, gpsTrace: RunDto["gpsTrace"], options?: { locationSource?: RunDto["locationSource"]; isDevSimulated?: boolean }) =>
    apiRequest<RunFinishResponseDto>(`/runs/${runId}/finish`, { method: "POST", body: JSON.stringify({ gpsTrace, ...options }) }),
  updateRunHealthMetadata: (runId: string, input: Partial<Pick<RunDto, "externalProvider" | "externalWorkoutId" | "externalSyncStatus" | "syncedToHealthAt" | "heartRateAvg" | "heartRateMax" | "caloriesBurned" | "steps" | "sourceDevice">>) =>
    apiRequest<RunDto>(`/runs/${runId}/health-metadata`, { method: "PATCH", body: JSON.stringify(input) }),
  myRuns: () => apiRequest<RunDto[]>("/runs/me"),
  myConquests: () => apiRequest<ConquestDto[]>("/conquests/me"),
  updateMe: (input: UpdateMeInput) =>
    apiRequest<AuthResponseDto["user"]>("/users/me", { method: "PATCH", body: JSON.stringify(input) }),
  territory: (id: string) => apiRequest<TerritoryDto>(`/territories/${id}`),
  healthStatus: () => apiRequest<HealthStatusDto>("/health/status"),
  connectHealth: (input: { provider: HealthProviderId; platform: "ios" | "android" | "external" | "mock"; permissionsGranted: boolean; importEnabled: boolean; exportEnabled: boolean }) =>
    apiRequest<HealthConnectionDto>("/health/connect", { method: "POST", body: JSON.stringify(input) }),
  disconnectHealth: (provider: HealthProviderId) => apiRequest<HealthConnectionDto>("/health/disconnect", { method: "POST", body: JSON.stringify({ provider }) }),
  syncHealth: (provider: HealthProviderId, input: { importEnabled?: boolean; exportEnabled?: boolean } = {}) =>
    apiRequest<{ status: "SUCCESS"; log: HealthSyncLogDto }>("/health/sync", { method: "POST", body: JSON.stringify({ provider, ...input }) }),
  healthLogs: () => apiRequest<HealthSyncLogDto[]>("/health/sync/logs"),
};
