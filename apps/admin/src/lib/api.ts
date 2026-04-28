import type { AdminOverviewDto, AdminTerritoryMetricsDto, AdminUserDto, AuthResponseDto, ConquestDto, HealthAdminOverviewDto, HealthProviderDto, HealthSyncLogDto, PaginatedResult, RunDto, UsageMetricDto } from "@rungo/types";
import type { TeamDto } from "@rungo/types";
import { adminEnv } from "./env";

const API_URL = adminEnv.VITE_API_URL;
const ACCESS_KEY = "rungo_admin_access";
const REFRESH_KEY = "rungo_admin_refresh";

export const tokenStore = {
  access: () => sessionStorage.getItem(ACCESS_KEY),
  refresh: () => sessionStorage.getItem(REFRESH_KEY),
  set(tokens: Pick<AuthResponseDto, "accessToken" | "refreshToken">) {
    sessionStorage.setItem(ACCESS_KEY, tokens.accessToken);
    sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  },
  clear() {
    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
  },
};

async function refreshAccessToken() {
  const refreshToken = tokenStore.refresh();
  if (!refreshToken) throw new Error("No refresh token");
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) throw new Error("Refresh failed");
  const data = (await response.json()) as AuthResponseDto;
  tokenStore.set(data);
  return data.accessToken;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = tokenStore.access();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (response.status === 401 && retry) {
    await refreshAccessToken();
    return apiFetch<T>(path, init, false);
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export const adminApi = {
  login: (email: string, password: string) =>
    apiFetch<AuthResponseDto>("/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  overview: () => apiFetch<AdminOverviewDto>("/admin/stats/overview"),
  usageByCountry: () => apiFetch<UsageMetricDto[]>("/admin/stats/usage-by-country"),
  usageByCity: () => apiFetch<UsageMetricDto[]>("/admin/stats/usage-by-city"),
  users: (params: URLSearchParams) => apiFetch<PaginatedResult<AdminUserDto>>(`/admin/users/search?${params.toString()}`),
  user: (id: string) => apiFetch<AdminUserDto>(`/users/${id}`),
  schemas: () => apiFetch<Array<{ name: string; fields: Array<{ name: string; type: string; kind: string }> }>>("/admin/database/schemas"),
  tables: () => apiFetch<string[]>("/admin/database/tables"),
  tableColumns: (name: string) => apiFetch<Array<{ name: string; type: string; kind: string; redacted: boolean }>>(`/admin/database/tables/${name}/columns`),
  table: (name: string, page = 1, pageSize = 25) =>
    apiFetch<{ tableName: string; rows: unknown[]; total: number; page: number; pageSize: number }>(`/admin/database/tables/${name}?page=${page}&pageSize=${pageSize}`),
  runs: (page = 1, pageSize = 20) => apiFetch<PaginatedResult<RunDto>>(`/admin/runs?page=${page}&pageSize=${pageSize}`),
  conquests: (page = 1, pageSize = 20) => apiFetch<PaginatedResult<ConquestDto>>(`/admin/conquests?page=${page}&pageSize=${pageSize}`),
  territoryMetrics: () => apiFetch<AdminTerritoryMetricsDto>("/admin/territory/metrics"),
  teams: () => apiFetch<TeamDto[]>("/admin/teams"),
  systemStatus: () => apiFetch<{ api: string; database: string; redis: string; timestamp: string }>("/admin/system/status"),
  healthOverview: () => apiFetch<HealthAdminOverviewDto>("/admin/health/overview"),
  healthProviders: () => apiFetch<HealthProviderDto[]>("/admin/health/providers"),
  healthSyncErrors: () => apiFetch<HealthSyncLogDto[]>("/admin/health/sync-errors"),
  logout: async () => {
    const refreshToken = tokenStore.refresh();
    if (!refreshToken) return;
    try {
      await apiFetch<{ ok: true }>("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) }, false);
    } finally {
      tokenStore.clear();
    }
  },
};
