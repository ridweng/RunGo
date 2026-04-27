import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ApplicationError } from "../application/errors";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest<Request & { url: string }>();

    const { statusCode, message } = this.normalize(exception);
    if (statusCode >= 500) this.logger.error(message, exception instanceof Error ? exception.stack : undefined);

    response.status(statusCode).json({
      statusCode,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private normalize(exception: unknown) {
    if (exception instanceof ApplicationError) {
      return { statusCode: exception.statusCode, message: exception.message };
    }

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      return {
        statusCode: exception.getStatus(),
        message: typeof response === "string" ? response : (response as { message?: string | string[] }).message ?? exception.message,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === "P2002") {
      return { statusCode: HttpStatus.CONFLICT, message: "A unique record already exists" };
    }

    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: "Internal server error" };
  }
}
