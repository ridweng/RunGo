import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import type { AuthResponseDto } from "@rungo/types";
import { LoginDto, RefreshDto, RegisterDto } from "../../../application/dto/auth.dto";
import { LoginUserUseCase, LogoutUseCase, RefreshSessionUseCase, RegisterUserUseCase } from "../../../application/use-cases/auth.use-cases";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import type { RequestWithUser } from "../../../common/request-user";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly loginUser: LoginUserUseCase,
    private readonly refreshSession: RefreshSessionUseCase,
    private readonly logout: LogoutUseCase,
  ) {}

  @Post("register")
  register(@Body() body: RegisterDto): Promise<AuthResponseDto> {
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

  @UseGuards(JwtAuthGuard)
  @Post("logout")
  logoutCurrent(@Req() request: RequestWithUser, @Body() body: Partial<RefreshDto>) {
    return this.logout.execute({ user: request.user, refreshToken: body.refreshToken });
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  me(@Req() request: RequestWithUser) {
    return request.user;
  }
}
