import { Body, Controller, Get, Inject, NotFoundException, Post, Query, Req, Res, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { AuthResponseDto, RegistrationResponseDto } from "@rungo/types";
import type { Response } from "express";
import { EmailVerificationStatusDto, LoginDto, RefreshDto, RegisterDto, ResendVerificationEmailDto, VerifyEmailDto } from "../../../application/dto/auth.dto";
import {
  EmailVerificationStatusUseCase,
  LoginUserUseCase,
  LogoutUseCase,
  RefreshSessionUseCase,
  RegisterUserUseCase,
  ResendVerificationEmailUseCase,
  VerifyEmailUseCase,
} from "../../../application/use-cases/auth.use-cases";
import { USER_REPOSITORY } from "../../../application/ports/tokens";
import type { UserRepositoryPort } from "../../../application/ports/repositories";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import type { RequestWithUser } from "../../../common/request-user";
import { toAuthUser } from "../../../domain/entities/user.entity";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly loginUser: LoginUserUseCase,
    private readonly refreshSession: RefreshSessionUseCase,
    private readonly logout: LogoutUseCase,
    private readonly verifyEmail: VerifyEmailUseCase,
    private readonly resendVerificationEmail: ResendVerificationEmailUseCase,
    private readonly emailVerificationStatus: EmailVerificationStatusUseCase,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
  ) {}

  @Post("register")
  register(@Body() body: RegisterDto): Promise<RegistrationResponseDto> {
    return this.registerUser.execute(body);
  }

  @Post("login")
  login(@Body() body: LoginDto): Promise<AuthResponseDto> {
    return this.loginUser.execute(body);
  }

  @Post("refresh")
  refresh(@Body() body: RefreshDto): Promise<AuthResponseDto> {
    return this.refreshSession.execute(body.refreshToken);
  }

  @Post("verify-email")
  verify(@Body() body: VerifyEmailDto) {
    return this.verifyEmail.execute(body.token);
  }

  @Get("confirm-email")
  async confirmFromEmail(@Query("token") token: string, @Res() response: Response) {
    return this.renderEmailConfirmation(token, response);
  }

  @Get("verify-email")
  async verifyFromEmail(@Query("token") token: string, @Res() response: Response) {
    return this.renderEmailConfirmation(token, response);
  }

  private async renderEmailConfirmation(token: string, response: Response) {
    try {
      await this.verifyEmail.execute(token ?? "");
      response.type("html").send(renderVerificationPage("success"));
    } catch {
      response.status(400).type("html").send(renderVerificationPage("error"));
    }
  }

  @Get("email-verification-status")
  status(@Query() query: EmailVerificationStatusDto) {
    return this.emailVerificationStatus.execute(query.email);
  }

  @Post("resend-verification-email")
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  resendVerification(@Body() body: ResendVerificationEmailDto) {
    return this.resendVerificationEmail.execute(body.email);
  }

  @UseGuards(JwtAuthGuard)
  @Post("logout")
  logoutCurrent(@Req() request: RequestWithUser, @Body() body: Partial<RefreshDto>) {
    return this.logout.execute({ user: request.user, refreshToken: body.refreshToken });
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(@Req() request: RequestWithUser) {
    const user = await this.users.findById(request.user.id);
    if (!user) throw new NotFoundException("User not found");
    return toAuthUser(user);
  }
}

function renderVerificationPage(status: "success" | "error") {
  const isSuccess = status === "success";
  const title = isSuccess ? "Email Verified" : "Verification Failed";
  const subtitle = isSuccess
    ? "Your RunGo email has been verified successfully."
    : "This verification link is invalid or expired.";
  const detail = isSuccess
    ? "This tab will close automatically in 10 seconds. If it stays open, you can close it manually."
    : "Request a new verification email from the RunGo app to continue.";
  const countdownBlock = isSuccess
    ? `<div style="margin-top:18px;padding:12px 14px;border-radius:14px;border:1px solid rgba(185,242,39,.22);background:rgba(185,242,39,.08);"><div id="countdown" style="color:#F8FAFC;font-size:14px;font-weight:700;">This tab will close automatically in 10 seconds.</div></div>`
    : "";
  const script = isSuccess
    ? `<script>
      (function () {
        var remaining = 10;
        var countdown = document.getElementById("countdown");
        var fallback = document.getElementById("fallback");
        var tick = function () {
          remaining -= 1;
          if (countdown) countdown.textContent = "This tab will close automatically in " + remaining + " seconds.";
          if (remaining <= 0) {
            clearInterval(timer);
            window.close();
            setTimeout(function () {
              if (fallback) fallback.style.display = "block";
            }, 250);
          }
        };
        var timer = setInterval(tick, 1000);
      })();
    </script>`
    : "";
  return `<!doctype html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>${title}</title>
      <style>
        :root { --ink:#050712; --panel:#0D1324; --text:#F8FAFC; --muted:#9AA8C7; --lime:#B9F227; --rose:#FF4D8D; --border:rgba(125,249,255,.16); }
        *{ box-sizing:border-box; }
        body{ margin:0; min-height:100vh; font-family: Inter, Arial, sans-serif; background: radial-gradient(1200px 600px at 10% 10%, #11251d 0%, transparent 60%), linear-gradient(160deg, #050712 0%, #0a1224 45%, #111827 100%); color:var(--text); display:flex; align-items:center; justify-content:center; padding:20px; }
        .card{ width:min(560px, 100%); border-radius:18px; border:1px solid var(--border); background:rgba(8,13,28,.9); padding:28px; box-shadow:0 20px 60px rgba(0,0,0,.4); }
        .eyebrow{ color:${isSuccess ? "var(--lime)" : "var(--rose)"}; text-transform:uppercase; letter-spacing:2px; font-size:12px; font-weight:800; margin:0 0 10px; }
        h1{ margin:0; font-size:34px; line-height:38px; }
        p{ margin:14px 0 0; color:var(--muted); line-height:1.6; }
        .fallback{ display:none; margin-top:12px; color:var(--text); font-size:14px; }
        .badge{ display:inline-flex; align-items:center; gap:8px; margin-bottom:14px; padding:8px 12px; border-radius:999px; background:rgba(185,242,39,.12); color:var(--lime); font-size:12px; font-weight:800; letter-spacing:1.4px; text-transform:uppercase; }
        .badge span{ width:10px; height:10px; border-radius:999px; background:var(--lime); box-shadow:0 0 12px rgba(185,242,39,.7); }
      </style>
    </head>
    <body>
      <main class="card">
        <p class="badge"><span></span>${isSuccess ? "Verified" : "Attention"}</p>
        <p class="eyebrow">${isSuccess ? "Runner Access" : "Verification Issue"}</p>
        <h1>${title}</h1>
        <p>${subtitle}</p>
        <p>${detail}</p>
        ${countdownBlock}
        <p id="fallback" class="fallback">${isSuccess ? "You can now return to the RunGo app." : "Request a new verification email from the RunGo app."}</p>
      </main>
      ${script}
    </body>
  </html>`;
}
