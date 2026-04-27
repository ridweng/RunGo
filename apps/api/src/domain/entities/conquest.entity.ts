import type { UUID } from "@rungo/types";

export type ConquestEntity = {
  id: UUID;
  userId: UUID;
  teamId: UUID;
  trailId: UUID | null;
  territoryId: UUID | null;
  runId: UUID;
  cityId: UUID;
  country: string;
  conqueredAt: Date;
};
