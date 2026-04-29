import { randomBytes, randomUUID } from "node:crypto";
import { Logger } from "@nestjs/common";
import type { AuthResponseDto, AuthUser, RegistrationResponseDto, UUID } from "@rungo/types";
import { normalizeEmail } from "../../domain/value-objects/email";
import { normalizeUsername } from "../../domain/value-objects/username";
import { toAuthUser, type UserEntity } from "../../domain/entities/user.entity";
import { ConflictError, UnauthorizedError } from "../errors";
import type { MailPort } from "../ports/mail";
import type { MetricsRepositoryPort, RefreshTokenRepositoryPort, TeamRepositoryPort, UserRepositoryPort } from "../ports/repositories";
import type { PasswordHasherPort, TokenServicePort } from "../ports/security";

type RegisterInput = {
  name: string;
  email: string;
  username?: string;
  password: string;
  confirmPassword: string;
  country: string;
  city: string;
  teamId?: UUID;
};

const normalizeDevSimulatorEmail = (value?: string | null) => value?.trim().toLowerCase() ?? "";

type LoginInput = {
  email: string;
  password: string;
};

export class RegisterUserUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly teams: TeamRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly mail: MailPort,
    private readonly metrics: MetricsRepositoryPort,
    private readonly appPublicUrl: string,
    private readonly verificationTokenTtlMinutes: number,
    private readonly devGpsSimulatorEmail: string,
  ) {}

  async execute(input: RegisterInput): Promise<RegistrationResponseDto> {
    const email = normalizeEmail(input.email);
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictError("Email is already registered");
    if (input.password !== input.confirmPassword) throw new ConflictError("Password and confirm password must match");

    const defaultTeam = input.teamId ? null : await this.teams.findDefault(input.city, input.country);
    const verificationToken = this.createVerificationToken();
    const expiresAt = this.verificationExpiresAt();
    const username = normalizeUsername(input.username?.trim() || this.usernameFromName(input.name, email));
    const user = await this.users.create({
      email,
      name: input.name.trim(),
      username,
      passwordHash: await this.hasher.hash(input.password),
      country: input.country.trim(),
      city: input.city.trim(),
      teamId: input.teamId ?? defaultTeam?.id ?? null,
      canUseDevGpsSimulator: normalizeDevSimulatorEmail(this.devGpsSimulatorEmail) === email,
      emailVerified: false,
      emailVerificationTokenHash: this.hasher.secureHash(verificationToken),
      emailVerificationTokenExpiresAt: expiresAt,
    });

    await this.metrics.record({
      type: "USER_REGISTERED",
      userId: user.id,
      country: user.country,
      city: user.city,
    });

    await this.sendVerificationEmail(user, verificationToken);
    await this.users.attachPendingInvites(user.email, user.id);

    return {
      status: "verification_required",
      message: "Check your email to verify your RunGo account.",
      email: user.email,
    };
  }

  private async sendVerificationEmail(user: UserEntity, token: string) {
    const verificationUrl = `${this.appPublicUrl.replace(/\/$/, "")}/auth/confirm-email?token=${encodeURIComponent(token)}`;
    await this.mail.sendEmailVerification({
      to: user.email,
      username: user.username,
      verificationUrl,
      expiresInMinutes: this.verificationTokenTtlMinutes,
    });
  }

  private createVerificationToken() {
    return randomBytes(32).toString("base64url");
  }

  private verificationExpiresAt() {
    return new Date(Date.now() + this.verificationTokenTtlMinutes * 60_000);
  }

  private usernameFromName(name: string, email: string) {
    const base = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 16);
    const suffix = this.hasher.secureHash(email).slice(0, 6);
    return `${base || "runner"}_${suffix}`;
  }
}

export class LoginUserUseCase {
  private readonly logger = new Logger(LoginUserUseCase.name);

  constructor(
    private readonly users: UserRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly tokens: TokenServicePort,
    private readonly refreshTokens: RefreshTokenRepositoryPort,
    private readonly metrics: MetricsRepositoryPort,
  ) {}

  async execute(input: LoginInput): Promise<AuthResponseDto> {
    const email = normalizeEmail(input.email);
    this.logger.log(JSON.stringify({ event: "auth_login_attempt", email, passwordLength: input.password.length }));

    const user = await this.users.findByEmail(email);
    if (!user) {
      this.logger.warn(JSON.stringify({ event: "auth_login_rejected", reason: "USER_NOT_FOUND", email }));
      throw new UnauthorizedError();
    }
    if (!user.isActive) {
      this.logger.warn(JSON.stringify({ event: "auth_login_rejected", reason: "USER_INACTIVE", email, userId: user.id }));
      throw new UnauthorizedError();
    }
    if (!user.emailVerified) {
      this.logger.warn(JSON.stringify({ event: "auth_login_rejected", reason: "EMAIL_UNVERIFIED", email, userId: user.id }));
      throw new UnauthorizedError("Email verification required");
    }

    const valid = await this.hasher.verify(user.passwordHash, input.password);
    if (!valid) {
      this.logger.warn(JSON.stringify({ event: "auth_login_rejected", reason: "PASSWORD_MISMATCH", email, userId: user.id }));
      throw new UnauthorizedError();
    }

    this.logger.log(JSON.stringify({ event: "auth_login_verified", email, userId: user.id, role: user.role }));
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

export class VerifyEmailUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly hasher: PasswordHasherPort,
  ) {}

  async execute(token: string): Promise<{ ok: true }> {
    const user = await this.users.findByEmailVerificationTokenHash(this.hasher.secureHash(token));
    if (!user || !user.emailVerificationTokenExpiresAt || user.emailVerificationTokenExpiresAt <= new Date()) {
      throw new UnauthorizedError("Email verification token is invalid or expired");
    }
    await this.users.markEmailVerified(user.id);
    return { ok: true };
  }
}

export class ResendVerificationEmailUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly mail: MailPort,
    private readonly appPublicUrl: string,
    private readonly verificationTokenTtlMinutes: number,
  ) {}

  async execute(emailInput: string): Promise<{ ok: true }> {
    const email = normalizeEmail(emailInput);
    const user = await this.users.findByEmail(email);
    if (!user || user.emailVerified || !user.isActive) return { ok: true };

    const token = randomBytes(32).toString("base64url");
    await this.users.setEmailVerificationToken(user.id, this.hasher.secureHash(token), new Date(Date.now() + this.verificationTokenTtlMinutes * 60_000));
    await this.mail.sendEmailVerification({
      to: user.email,
      username: user.username,
      verificationUrl: `${this.appPublicUrl.replace(/\/$/, "")}/auth/confirm-email?token=${encodeURIComponent(token)}`,
      expiresInMinutes: this.verificationTokenTtlMinutes,
    });
    return { ok: true };
  }
}

export class EmailVerificationStatusUseCase {
  constructor(private readonly users: UserRepositoryPort) {}

  async execute(emailInput: string): Promise<{ verified: boolean }> {
    const email = normalizeEmail(emailInput);
    const user = await this.users.findByEmail(email);
    return { verified: Boolean(user?.isActive && user.emailVerified) };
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
    if (!user.emailVerified) throw new UnauthorizedError("Email verification required");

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
