import type { UUID } from "@rungo/types";

export type TeamEntity = {
  id: UUID;
  name: string;
  color: string;
  city: string;
  country: string;
  createdAt: Date;
};
