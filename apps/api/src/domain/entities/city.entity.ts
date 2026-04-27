import type { UUID } from "@rungo/types";

export type CityEntity = {
  id: UUID;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
};
