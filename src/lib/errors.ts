export class AppError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly safeMessage: string;

  constructor(
    message: string,
    options: { code: string; statusCode?: number; safeMessage?: string },
  ) {
    super(message);
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode ?? 500;
    this.safeMessage = options.safeMessage ?? message;
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "Vous n'êtes pas autorisé à effectuer cette action.") {
    super(message, {
      code: "FORBIDDEN",
      statusCode: 403,
      safeMessage: message,
    });
    this.name = "AuthorizationError";
  }
}

export class ValidationError extends AppError {
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    fieldErrors: Record<string, string[]>,
    message = "Les données fournies sont invalides.",
  ) {
    super(message, {
      code: "VALIDATION_ERROR",
      statusCode: 422,
      safeMessage: message,
    });
    this.name = "ValidationError";
    this.fieldErrors = fieldErrors;
  }
}

export class NotFoundError extends AppError {
  constructor(message = "La ressource demandée est introuvable.") {
    super(message, {
      code: "NOT_FOUND",
      statusCode: 404,
      safeMessage: message,
    });
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "Cette valeur est déjà utilisée.") {
    super(message, {
      code: "CONFLICT",
      statusCode: 409,
      safeMessage: message,
    });
    this.name = "ConflictError";
  }
}

export class BusinessRuleError extends AppError {
  constructor(message: string) {
    super(message, {
      code: "BUSINESS_RULE",
      statusCode: 422,
      safeMessage: message,
    });
    this.name = "BusinessRuleError";
  }
}

export class DatabaseUnavailableError extends AppError {
  constructor(
    message = "La base de données est temporairement indisponible. Réessayez plus tard.",
  ) {
    super(message, {
      code: "DATABASE_UNAVAILABLE",
      statusCode: 503,
      safeMessage: message,
    });
    this.name = "DatabaseUnavailableError";
  }
}

export type ActionResult =
  | { success: true; message?: string }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export function actionFailure(
  error: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult {
  return { success: false, error, fieldErrors };
}
