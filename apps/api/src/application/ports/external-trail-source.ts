import type { GeoJsonLineString } from "@rungo/types";

export type ImportedTrail = {
  name: string;
  description: string;
  distanceMeters: number;
  estimatedDurationMinutes: number;
  geoJsonPath: GeoJsonLineString;
  source: string;
};

export interface ExternalTrailSourcePort {
  importForCity(city: string, country: string): Promise<ImportedTrail[]>;
}
