import { create } from "zustand";
import type { AuthUser, RegistrationResponseDto } from "@rungo/types";
import { api } from "../services/api";
import { tokenStorage } from "../services/tokenStorage";

function debugLog(event: string, data?: Record<string, unknown>) {
  if (!__DEV__) return;
  console.log(`[RunGo Auth] ${event}`, JSON.stringify(data ?? {}));
}

type AuthState = {
  user: AuthUser | null;
  isReady: boolean;
  loading: boolean;
  bootstrapError: string | null;
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; confirmPassword: string; country: string; city: string }) => Promise<RegistrationResponseDto>;
  updateUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isReady: false,
  loading: false,
  bootstrapError: null,
  async bootstrap() {
    debugLog("bootstrap:start");
    try {
      const user = await api.me();
      debugLog("bootstrap:success", { userId: user.id, email: user.email });
      set({ user, isReady: true, bootstrapError: null });
    } catch (error) {
      await tokenStorage.clear();
      const message = error instanceof Error ? error.message : "Could not reach the API.";
      const bootstrapError =
        message === "Authentication failed" || message === "Unauthorized" || message === "No auth token" || message === "Missing refresh token"
          ? null
          : message;
      debugLog("bootstrap:error", { message, bootstrapError });
      set({ user: null, isReady: true, bootstrapError });
    }
  },
  async login(email, password) {
    debugLog("login:start", { email: email.trim().toLowerCase(), passwordLength: password.length });
    set({ loading: true });
    try {
      const response = await api.login(email, password);
      await tokenStorage.set(response.accessToken, response.refreshToken);
      debugLog("login:success", { userId: response.user.id, email: response.user.email });
      set({ user: response.user, bootstrapError: null });
    } finally {
      set({ loading: false });
    }
  },
  async register(input) {
    set({ loading: true });
    try {
      const response = await api.register(input);
      await tokenStorage.clear();
      set({ user: null, bootstrapError: null });
      return response;
    } finally {
      set({ loading: false });
    }
  },
  updateUser(user) {
    set({ user });
  },
  async logout() {
    try {
      await api.logout();
    } catch {
      // Local logout remains best-effort if network/session is unavailable.
    }
    await tokenStorage.clear();
    set({ user: null });
  },
}));
