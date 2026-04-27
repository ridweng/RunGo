import type { UUID } from "@rungo/types";

export type DomainEvent = {
  name: string;
  userId?: UUID;
  city?: string;
  country?: string;
  metadata?: Record<string, unknown>;
  occurredAt: Date;
};
