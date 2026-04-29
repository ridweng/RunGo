import { ExecutionContext, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  private readonly logger = new Logger(JwtAuthGuard.name);

  handleRequest<TUser = unknown>(err: unknown, user: TUser, info: { message?: string } | undefined, context: ExecutionContext): TUser {
    const request = context.switchToHttp().getRequest<{ url?: string; method?: string; requestId?: string }>();
    if (err || !user) {
      this.logger.warn(
        JSON.stringify({
          event: "auth_guard_rejected",
          method: request.method ?? "unknown",
          path: request.url ?? "unknown",
          requestId: request.requestId ?? "unknown",
          reason: info?.message ?? (err instanceof Error ? err.message : "Unauthorized"),
        }),
      );
      throw err || new UnauthorizedException(info?.message ?? "Unauthorized");
    }
    return user;
  }
}
