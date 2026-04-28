import { create } from "zustand";
import type { GpsPoint, RunDto, RunFinishResponseDto } from "@rungo/types";

type RunState = {
  activeRun: RunDto | null;
  trace: GpsPoint[];
  latestSummary: RunFinishResponseDto | null;
  setActiveRun: (run: RunDto | null) => void;
  addPoint: (point: GpsPoint) => void;
  resetTrace: () => void;
  setSummary: (summary: RunFinishResponseDto | null) => void;
};

export const useRunStore = create<RunState>((set) => ({
  activeRun: null,
  trace: [],
  latestSummary: null,
  setActiveRun: (activeRun) => set({ activeRun }),
  addPoint: (point) => set((state) => ({ trace: [...state.trace, point] })),
  resetTrace: () => set({ trace: [] }),
  setSummary: (latestSummary) => set({ latestSummary }),
}));
