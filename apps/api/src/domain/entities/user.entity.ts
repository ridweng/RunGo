import type { UserRole, UUID } from "@rungo/types";

export type UserEntity = {
  id: UUID;
  email: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  country: string;
  city: string;
  teamId: UUID | null;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
  isActive: boolean;
};

export const toAuthUser = (user: UserEntity) => ({
  id: user.id,
  email: user.email,
  username: user.username,
  role: user.role,
  country: user.country,
  city: user.city,
  teamId: user.teamId,
});
