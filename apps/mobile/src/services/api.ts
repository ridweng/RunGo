import type { AuthResponseDto, CityDto, ConquestDto, RunDto, TeamLeaderboardDto, TerritoryDto, TrailDto } from "@rungo/types";
import { tokenStorage } from "./tokenStorage";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

async function refreshToken() {
  const storedRefreshToken = await tokenStorage.getRefreshToken();
  if (!storedRefreshToken) throw new Error("Missing refresh token");

  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: storedRefreshToken }),
  });
  if (!response.ok) throw new Error("Session expired");
  const data = (await response.json()) as AuthResponseDto;
  await tokenStorage.set(data.accessToken, data.refreshToken);
  return data.accessToken;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  const token = await tokenStorage.getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (response.status === 401 && retry) {
    await refreshToken();
    return apiRequest<T>(path, options, false);
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponseDto>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }, false),
  register: (input: { email: string; password: string; username: string; country: string; city: string }) =>
    apiRequest<AuthResponseDto>("/auth/register", { method: "POST", body: JSON.stringify(input) }, false),
  me: () => apiRequest<AuthResponseDto["user"]>("/auth/me"),
  cities: () => apiRequest<CityDto[]>("/cities"),
  trails: (cityId: string) => apiRequest<TrailDto[]>(`/cities/${cityId}/trails`),
  territories: (cityId: string) => apiRequest<TerritoryDto[]>(`/cities/${cityId}/territories`),
  teams: () => apiRequest<TeamLeaderboardDto[]>("/teams/leaderboard"),
  startRun: (cityId: string) => apiRequest<RunDto>("/runs/start", { method: "POST", body: JSON.stringify({ cityId }) }),
  finishRun: (runId: string, gpsTrace: RunDto["gpsTrace"]) =>
    apiRequest<{ run: RunDto; conquests: ConquestDto[] }>(`/runs/${runId}/finish`, { method: "POST", body: JSON.stringify({ gpsTrace }) }),
  myRuns: () => apiRequest<RunDto[]>("/runs/me"),
  myConquests: () => apiRequest<ConquestDto[]>("/conquests/me"),
  updateMe: (input: Partial<{ username: string; country: string; city: string; teamId: string }>) =>
    apiRequest<AuthResponseDto["user"]>("/users/me", { method: "PATCH", body: JSON.stringify(input) }),
  territory: (id: string) => apiRequest<TerritoryDto>(`/territories/${id}`),
};
