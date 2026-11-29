export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "EXTERNAL_SERVICE_ERROR"
  | "INTERNAL_ERROR";

export type FieldErrors = Record<string, string[]>;

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly options?: {
      fieldErrors?: FieldErrors;
      cause?: unknown;
      expose?: boolean;
      retryAfter?: number;
    },
  ) {
    super(message, { cause: options?.cause });
    this.name = "AppError";
  }
}
