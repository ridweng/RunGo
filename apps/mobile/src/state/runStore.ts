import { create } from "zustand";
import type { ConquestDto, GpsPoint, RunDto } from "@rungo/types";

type RunState = {
  activeRun: RunDto | null;
  trace: GpsPoint[];
  latestSummary: { run: RunDto; conquests: ConquestDto[] } | null;
  setActiveRun: (run: RunDto | null) => void;
  addPoint: (point: GpsPoint) => void;
  resetTrace: () => void;
  setSummary: (summary: { run: RunDto; conquests: ConquestDto[] } | null) => void;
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
