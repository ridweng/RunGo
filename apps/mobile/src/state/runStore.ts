import { create } from "zustand";
import type { GpsPoint, RunDto, RunFinishResponseDto } from "@rungo/types";

type RunState = {
  activeRun: RunDto | null;
  trace: GpsPoint[];
  latestSummary: RunFinishResponseDto | null;
  lastFinishError: string | null;
  setActiveRun: (run: RunDto | null) => void;
  addPoint: (point: GpsPoint) => void;
  resetTrace: () => void;
  setSummary: (summary: RunFinishResponseDto | null) => void;
  setLastFinishError: (error: string | null) => void;
};

export const useRunStore = create<RunState>((set) => ({
  activeRun: null,
  trace: [],
  latestSummary: null,
  lastFinishError: null,
  setActiveRun: (activeRun) => set({ activeRun }),
  addPoint: (point) => set((state) => ({ trace: [...state.trace, point] })),
  resetTrace: () => set({ trace: [] }),
  setSummary: (latestSummary) => set({ latestSummary }),
  setLastFinishError: (lastFinishError) => set({ lastFinishError }),
}));
