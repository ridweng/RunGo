export class ApplicationError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
  }
}

export class NotFoundError extends ApplicationError {
  constructor(message = "Resource not found") {
    super(message, 404);
  }
}

export class ConflictError extends ApplicationError {
  constructor(message = "Resource already exists") {
    super(message, 409);
  }
}

export class UnauthorizedError extends ApplicationError {
  constructor(message = "Authentication failed") {
    super(message, 401);
  }
}

export class ForbiddenError extends ApplicationError {
  constructor(message = "Action is not allowed") {
    super(message, 403);
  }
}
