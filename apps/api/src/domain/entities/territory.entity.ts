import type { GeoJsonPolygon, UUID } from "@rungo/types";

export type TerritoryEntity = {
  id: UUID;
  cityId: UUID;
  name: string;
  geoJsonPolygon: GeoJsonPolygon;
  controlledByTeamId: UUID | null;
  createdAt: Date;
  updatedAt: Date;
};
