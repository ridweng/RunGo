import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export type RequestWithRequestId = Request & { requestId?: string };

export function requestIdMiddleware(request: RequestWithRequestId, response: Response, next: NextFunction) {
  const headerValue = request.header("x-request-id");
  const requestId = headerValue?.trim() || randomUUID();
  request.requestId = requestId;
  response.setHeader("x-request-id", requestId);
  next();
}

