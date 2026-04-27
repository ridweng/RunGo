import { create } from "zustand";
import type { AuthUser } from "@rungo/types";
import { api } from "../services/api";
import { tokenStorage } from "../services/tokenStorage";

type AuthState = {
  user: AuthUser | null;
  isReady: boolean;
  loading: boolean;
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; username: string; country: string; city: string }) => Promise<void>;
  updateUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isReady: false,
  loading: false,
  async bootstrap() {
    try {
      const user = await api.me();
      set({ user, isReady: true });
    } catch {
      await tokenStorage.clear();
      set({ user: null, isReady: true });
    }
  },
  async login(email, password) {
    set({ loading: true });
    try {
      const response = await api.login(email, password);
      await tokenStorage.set(response.accessToken, response.refreshToken);
      set({ user: response.user });
    } finally {
      set({ loading: false });
    }
  },
  async register(input) {
    set({ loading: true });
    try {
      const response = await api.register(input);
      await tokenStorage.set(response.accessToken, response.refreshToken);
      set({ user: response.user });
    } finally {
      set({ loading: false });
    }
  },
  updateUser(user) {
    set({ user });
  },
  async logout() {
    await tokenStorage.clear();
    set({ user: null });
  },
}));
