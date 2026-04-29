import type { UserRole, UUID } from "@rungo/types";

export type UserEntity = {
  id: UUID;
  email: string;
  name: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  country: string;
  city: string;
  languagePreference: "en" | "es" | null;
  teamId: UUID | null;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
  isActive: boolean;
  canUseDevGpsSimulator: boolean;
  emailVerified: boolean;
  emailVerifiedAt: Date | null;
  emailVerificationTokenHash: string | null;
  emailVerificationTokenExpiresAt: Date | null;
};

export const toAuthUser = (user: UserEntity) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  username: user.username,
  role: user.role,
  country: user.country,
  city: user.city,
  languagePreference: user.languagePreference,
  teamId: user.teamId,
  canUseDevGpsSimulator: user.canUseDevGpsSimulator,
});
