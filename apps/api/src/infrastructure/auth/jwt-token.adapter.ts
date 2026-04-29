import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { AuthUser, UUID } from "@rungo/types";
import type { RefreshTokenPayload, TokenServicePort } from "../../application/ports/security";

const durationToMs = (duration: string): number => {
  const match = duration.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return amount * multipliers[unit as keyof typeof multipliers];
};

@Injectable()
export class JwtTokenAdapter implements TokenServicePort {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async createAccessToken(user: AuthUser) {
    return this.jwt.signAsync(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        username: user.username,
        role: user.role,
        teamId: user.teamId,
        city: user.city,
        country: user.country,
        languagePreference: user.languagePreference,
        canUseDevGpsSimulator: user.canUseDevGpsSimulator,
      },
      {
        secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
        expiresIn: this.config.get<string>("JWT_ACCESS_TTL") ?? "15m",
      },
    );
  }

  async createRefreshToken(user: AuthUser, sessionId: UUID) {
    return this.jwt.signAsync(
      {
        sub: user.id,
        sid: sessionId,
        type: "refresh",
      },
      {
        secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
        expiresIn: this.config.get<string>("JWT_REFRESH_TTL") ?? "30d",
      },
    );
  }

  async verifyRefreshToken(token: string) {
    try {
      const payload = await this.jwt.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
      });
      if (payload.type !== "refresh") throw new UnauthorizedException();
      return payload;
    } catch {
      throw new UnauthorizedException("Refresh token is invalid");
    }
  }

  refreshTokenExpiresAt() {
    return new Date(Date.now() + durationToMs(this.config.get<string>("JWT_REFRESH_TTL") ?? "30d"));
  }
}
