import type { Difficulty, GeoJsonLineString, UUID } from "@rungo/types";

export type TrailEntity = {
  id: UUID;
  cityId: UUID;
  name: string;
  description: string;
  difficulty: Difficulty;
  distanceMeters: number;
  estimatedDurationMinutes: number;
  geoJsonPath: GeoJsonLineString;
  source: string;
  createdAt: Date;
};
