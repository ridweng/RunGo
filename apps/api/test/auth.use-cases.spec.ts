import {
  EmailVerificationStatusUseCase,
  LoginUserUseCase,
  LogoutUseCase,
  RefreshSessionUseCase,
  RegisterUserUseCase,
  ResendVerificationEmailUseCase,
  VerifyEmailUseCase,
} from "../src/application/use-cases/auth.use-cases";
import { UnauthorizedError } from "../src/application/errors";

const baseUser = {
  id: "user-1",
  email: "runner@example.com",
  name: "Runner One",
  username: "runner",
  role: "USER" as const,
  country: "United Kingdom",
  city: "London",
  languagePreference: "en" as const,
  teamId: null,
  passwordHash: "stored-hash",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastLoginAt: null,
  isActive: true,
  canUseDevGpsSimulator: false,
  emailVerified: true,
  emailVerifiedAt: new Date(),
  emailVerificationTokenHash: null,
  emailVerificationTokenExpiresAt: null,
};

describe("Auth use cases", () => {
  it("registers an unverified user and sends a verification email", async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((input) => Promise.resolve({ ...baseUser, ...input, emailVerified: false })),
      attachPendingInvites: jest.fn(),
    };
    const teams = { findDefault: jest.fn().mockResolvedValue(null) };
    const hasher = {
      hash: jest.fn().mockResolvedValue("password-hash"),
      secureHash: jest.fn((value: string) => `sha-${value}`),
    };
    const mail = { sendEmailVerification: jest.fn() };
    const metrics = { record: jest.fn() };

    const register = new RegisterUserUseCase(users as never, teams as never, hasher as never, mail as never, metrics as never, "http://localhost:3001", 60, "");
    const result = await register.execute({
      email: "runner@example.com",
      name: "Runner One",
      password: "Runner123!",
      confirmPassword: "Runner123!",
      country: "United Kingdom",
      city: "London",
    });

    expect(result.status).toBe("verification_required");
    expect(users.create).toHaveBeenCalledWith(expect.objectContaining({ emailVerified: false, emailVerificationTokenHash: expect.any(String) }));
    expect(users.attachPendingInvites).toHaveBeenCalledWith("runner@example.com", "user-1");
    expect(mail.sendEmailVerification).toHaveBeenCalledWith(expect.objectContaining({ to: "runner@example.com", verificationUrl: expect.stringContaining("/auth/confirm-email?token=") }));
  });

  it("rejects login for unverified users", async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValue({ ...baseUser, emailVerified: false }),
    };
    const login = new LoginUserUseCase(users as never, { verify: jest.fn() } as never, {} as never, {} as never, { record: jest.fn() } as never);

    await expect(login.execute({ email: "runner@example.com", password: "Runner123!" })).rejects.toThrow("Email verification required");
  });

  it("grants the dev GPS simulator capability only to the configured dev email", async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((input) => Promise.resolve({ ...baseUser, ...input, emailVerified: false })),
      attachPendingInvites: jest.fn(),
    };
    const teams = { findDefault: jest.fn().mockResolvedValue(null) };
    const hasher = {
      hash: jest.fn().mockResolvedValue("password-hash"),
      secureHash: jest.fn((value: string) => `sha-${value}`),
    };
    const mail = { sendEmailVerification: jest.fn() };
    const metrics = { record: jest.fn() };
    const register = new RegisterUserUseCase(
      users as never,
      teams as never,
      hasher as never,
      mail as never,
      metrics as never,
      "http://localhost:3001",
      60,
      "dev.runner@example.com",
    );

    await register.execute({
      email: "dev.runner@example.com",
      name: "Dev Runner",
      password: "Runner123!",
      confirmPassword: "Runner123!",
      country: "United Kingdom",
      city: "London",
    });
    await register.execute({
      email: "runner@example.com",
      name: "Runner One",
      password: "Runner123!",
      confirmPassword: "Runner123!",
      country: "United Kingdom",
      city: "London",
    });

    expect(users.create).toHaveBeenNthCalledWith(1, expect.objectContaining({ canUseDevGpsSimulator: true }));
    expect(users.create).toHaveBeenNthCalledWith(2, expect.objectContaining({ canUseDevGpsSimulator: false }));
  });

  it("verifies a valid email token", async () => {
    const users = {
      findByEmailVerificationTokenHash: jest.fn().mockResolvedValue({
        ...baseUser,
        emailVerified: false,
        emailVerificationTokenHash: "sha-token",
        emailVerificationTokenExpiresAt: new Date(Date.now() + 60_000),
      }),
      markEmailVerified: jest.fn().mockResolvedValue({ ...baseUser, emailVerified: true }),
    };
    const verify = new VerifyEmailUseCase(users as never, { secureHash: jest.fn(() => "sha-token") } as never);

    await expect(verify.execute("token")).resolves.toEqual({ ok: true });
    expect(users.markEmailVerified).toHaveBeenCalledWith("user-1");
  });

  it("rejects expired or invalid email tokens", async () => {
    const users = {
      findByEmailVerificationTokenHash: jest.fn().mockResolvedValue({
        ...baseUser,
        emailVerified: false,
        emailVerificationTokenExpiresAt: new Date(Date.now() - 60_000),
      }),
    };
    const verify = new VerifyEmailUseCase(users as never, { secureHash: jest.fn(() => "sha-token") } as never);

    await expect(verify.execute("token")).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("resends verification without leaking unknown emails", async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValue({ ...baseUser, emailVerified: false }),
      setEmailVerificationToken: jest.fn(),
    };
    const mail = { sendEmailVerification: jest.fn() };
    const resend = new ResendVerificationEmailUseCase(users as never, { secureHash: jest.fn((value: string) => `sha-${value}`) } as never, mail as never, "http://localhost:3001", 60);

    await expect(resend.execute("runner@example.com")).resolves.toEqual({ ok: true });
    expect(users.setEmailVerificationToken).toHaveBeenCalled();
    expect(mail.sendEmailVerification).toHaveBeenCalled();
  });

  it("returns verification status without exposing account existence", async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValueOnce({ ...baseUser, emailVerified: true }).mockResolvedValueOnce(null),
    };
    const status = new EmailVerificationStatusUseCase(users as never);
    await expect(status.execute("runner@example.com")).resolves.toEqual({ verified: true });
    await expect(status.execute("missing@example.com")).resolves.toEqual({ verified: false });
  });

  it("allows verified users to login and rotate refresh token sessions", async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValue(baseUser),
      findById: jest.fn().mockResolvedValue(baseUser),
      updateLastLogin: jest.fn(),
    };
    const hasher = {
      verify: jest.fn().mockResolvedValue(true),
      secureHash: jest.fn((value: string) => `sha-${value}`),
    };
    const tokens = {
      createAccessToken: jest.fn().mockResolvedValue("access-token"),
      createRefreshToken: jest.fn().mockResolvedValue("refresh-token-next"),
      verifyRefreshToken: jest.fn().mockResolvedValue({ sub: "user-1", sid: "session-1", type: "refresh" }),
      refreshTokenExpiresAt: jest.fn().mockReturnValue(new Date(Date.now() + 60_000)),
    };
    const refreshTokens = {
      create: jest.fn(),
      findActiveByHash: jest.fn().mockResolvedValue({ id: "session-1", userId: "user-1", expiresAt: new Date(Date.now() + 60_000) }),
      revoke: jest.fn(),
      revokeAllForUser: jest.fn(),
    };
    const metrics = { record: jest.fn() };

    const login = new LoginUserUseCase(users as never, hasher as never, tokens as never, refreshTokens as never, metrics as never);
    const refresh = new RefreshSessionUseCase(users as never, hasher as never, tokens as never, refreshTokens as never);
    const logout = new LogoutUseCase(hasher as never, tokens as never, refreshTokens as never, metrics as never);

    const loginResult = await login.execute({ email: "runner@example.com", password: "Runner123!" });
    expect(loginResult.accessToken).toBe("access-token");

    const refreshResult = await refresh.execute("refresh-token-current");
    expect(refreshResult.accessToken).toBe("access-token");
    expect(refreshTokens.revoke).toHaveBeenCalled();

    await logout.execute({ user: baseUser, refreshToken: "refresh-token-current" });
    expect(metrics.record).toHaveBeenCalledWith(expect.objectContaining({ type: "LOGOUT" }));
  });
});
