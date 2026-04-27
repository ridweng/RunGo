import type { GpsPoint, RunStatus, UUID } from "@rungo/types";

export type RunEntity = {
  id: UUID;
  userId: UUID;
  cityId: UUID;
  startedAt: Date;
  endedAt: Date | null;
  distanceMeters: number;
  durationSeconds: number;
  averagePace: number;
  gpsTrace: GpsPoint[];
  status: RunStatus;
  createdAt: Date;
};
