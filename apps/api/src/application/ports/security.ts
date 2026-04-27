import type { AuthUser, UUID } from "@rungo/types";

export type AccessTokenPayload = {
  sub: UUID;
  email: string;
  username: string;
  role: AuthUser["role"];
  teamId: UUID | null;
  city: string;
  country: string;
};

export type RefreshTokenPayload = {
  sub: UUID;
  sid: UUID;
  type: "refresh";
};

export interface PasswordHasherPort {
  hash(password: string): Promise<string>;
  verify(hash: string, password: string): Promise<boolean>;
  secureHash(value: string): string;
}

export interface TokenServicePort {
  createAccessToken(user: AuthUser): Promise<string>;
  createRefreshToken(user: AuthUser, sessionId: UUID): Promise<string>;
  verifyRefreshToken(token: string): Promise<RefreshTokenPayload>;
  refreshTokenExpiresAt(): Date;
}
