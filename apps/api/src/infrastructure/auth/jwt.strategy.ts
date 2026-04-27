import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import type { AuthUser } from "@rungo/types";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>("JWT_ACCESS_SECRET"),
    });
  }

  validate(payload: {
    sub: string;
    email: string;
    role: AuthUser["role"];
    teamId: string | null;
    city: string;
    country: string;
  }): AuthUser {
    return {
      id: payload.sub,
      email: payload.email,
      username: payload.email.split("@")[0] ?? "runner",
      role: payload.role,
      teamId: payload.teamId,
      city: payload.city,
      country: payload.country,
    };
  }
}
