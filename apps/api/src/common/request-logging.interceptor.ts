import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from "@nestjs/common";
import { Observable, tap } from "rxjs";
import type { Request, Response } from "express";
import type { RequestWithRequestId } from "./request-id.middleware";

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithRequestId & Request>();
    const response = http.getResponse<Response>();
    const started = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const elapsedMs = Date.now() - started;
          this.logger.log(
            JSON.stringify({
              event: "http_request",
              requestId: request.requestId ?? "unknown",
              method: request.method,
              path: request.url,
              statusCode: response.statusCode,
              elapsedMs,
            }),
          );
        },
      }),
    );
  }
}

