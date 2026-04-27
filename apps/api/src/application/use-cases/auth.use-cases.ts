import { randomUUID } from "node:crypto";
import type { AuthResponseDto, AuthUser, UUID } from "@rungo/types";
import { normalizeEmail } from "../../domain/value-objects/email";
import { normalizeUsername } from "../../domain/value-objects/username";
import { toAuthUser, type UserEntity } from "../../domain/entities/user.entity";
import { ConflictError, UnauthorizedError } from "../errors";
import type { MetricsRepositoryPort, RefreshTokenRepositoryPort, TeamRepositoryPort, UserRepositoryPort } from "../ports/repositories";
import type { PasswordHasherPort, TokenServicePort } from "../ports/security";

type RegisterInput = {
  email: string;
  username: string;
  password: string;
  country: string;
  city: string;
  teamId?: UUID;
};

type LoginInput = {
  email: string;
  password: string;
};

export class RegisterUserUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly teams: TeamRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly tokens: TokenServicePort,
    private readonly refreshTokens: RefreshTokenRepositoryPort,
    private readonly metrics: MetricsRepositoryPort,
  ) {}

  async execute(input: RegisterInput): Promise<AuthResponseDto> {
    const email = normalizeEmail(input.email);
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictError("Email is already registered");

    const defaultTeam = input.teamId ? null : await this.teams.findDefault(input.city, input.country);
    const user = await this.users.create({
      email,
      username: normalizeUsername(input.username),
      passwordHash: await this.hasher.hash(input.password),
      country: input.country.trim(),
      city: input.city.trim(),
      teamId: input.teamId ?? defaultTeam?.id ?? null,
    });

    await this.metrics.record({
      type: "USER_REGISTERED",
      userId: user.id,
      country: user.country,
      city: user.city,
    });

    return this.issueTokens(user);
  }

  private async issueTokens(user: UserEntity): Promise<AuthResponseDto> {
    const authUser = toAuthUser(user);
    const sessionId = randomUUID();
    const refreshToken = await this.tokens.createRefreshToken(authUser, sessionId);
    await this.refreshTokens.create({
      id: sessionId,
      userId: user.id,
      tokenHash: this.hasher.secureHash(refreshToken),
      expiresAt: this.tokens.refreshTokenExpiresAt(),
    });

    return {
      user: authUser,
      accessToken: await this.tokens.createAccessToken(authUser),
      refreshToken,
    };
  }
}

export class LoginUserUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly tokens: TokenServicePort,
    private readonly refreshTokens: RefreshTokenRepositoryPort,
    private readonly metrics: MetricsRepositoryPort,
  ) {}

  async execute(input: LoginInput): Promise<AuthResponseDto> {
    const user = await this.users.findByEmail(normalizeEmail(input.email));
    if (!user || !user.isActive) throw new UnauthorizedError();

    const valid = await this.hasher.verify(user.passwordHash, input.password);
    if (!valid) throw new UnauthorizedError();

    await this.users.updateLastLogin(user.id);
    await this.metrics.record({
      type: user.role === "ADMIN" ? "ADMIN_LOGIN" : "LOGIN",
      userId: user.id,
      country: user.country,
      city: user.city,
    });

    const currentUser = { ...user, lastLoginAt: new Date() };
    return this.issueTokens(currentUser);
  }

  private async issueTokens(user: UserEntity): Promise<AuthResponseDto> {
    const authUser = toAuthUser(user);
    const sessionId = randomUUID();
    const refreshToken = await this.tokens.createRefreshToken(authUser, sessionId);
    await this.refreshTokens.create({
      id: sessionId,
      userId: user.id,
      tokenHash: this.hasher.secureHash(refreshToken),
      expiresAt: this.tokens.refreshTokenExpiresAt(),
    });

    return {
      user: authUser,
      accessToken: await this.tokens.createAccessToken(authUser),
      refreshToken,
    };
  }
}

export class RefreshSessionUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly tokens: TokenServicePort,
    private readonly refreshTokens: RefreshTokenRepositoryPort,
  ) {}

  async execute(refreshToken: string): Promise<AuthResponseDto> {
    const payload = await this.tokens.verifyRefreshToken(refreshToken);
    const session = await this.refreshTokens.findActiveByHash(this.hasher.secureHash(refreshToken));
    if (!session || session.id !== payload.sid) throw new UnauthorizedError("Refresh token is invalid");

    const user = await this.users.findById(payload.sub);
    if (!user || !user.isActive) throw new UnauthorizedError();

    const authUser = toAuthUser(user);
    const nextSessionId = randomUUID();
    const nextRefreshToken = await this.tokens.createRefreshToken(authUser, nextSessionId);

    await this.refreshTokens.create({
      id: nextSessionId,
      userId: user.id,
      tokenHash: this.hasher.secureHash(nextRefreshToken),
      expiresAt: this.tokens.refreshTokenExpiresAt(),
    });
    await this.refreshTokens.revoke(session.id, nextSessionId);

    return {
      user: authUser,
      accessToken: await this.tokens.createAccessToken(authUser),
      refreshToken: nextRefreshToken,
    };
  }
}

export class LogoutUseCase {
  constructor(
    private readonly hasher: PasswordHasherPort,
    private readonly tokens: TokenServicePort,
    private readonly refreshTokens: RefreshTokenRepositoryPort,
    private readonly metrics: MetricsRepositoryPort,
  ) {}

  async execute(input: { refreshToken?: string | undefined; user?: AuthUser | undefined }): Promise<{ ok: true }> {
    if (input.refreshToken) {
      try {
        await this.tokens.verifyRefreshToken(input.refreshToken);
        const session = await this.refreshTokens.findActiveByHash(this.hasher.secureHash(input.refreshToken));
        if (session) await this.refreshTokens.revoke(session.id);
      } catch {
        // Logout is idempotent by design.
      }
    }

    if (input.user) {
      await this.metrics.record({
        type: "LOGOUT",
        userId: input.user.id,
        country: input.user.country,
        city: input.user.city,
      });
    }

    return { ok: true };
  }
}
