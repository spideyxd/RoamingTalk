export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'http'
  | 'not_found'
  | 'validation'
  | 'unavailable'
  | 'unknown';

interface AppErrorOptions {
  status?: number;
  /** Message safe to show to the user, usually supplied by the server. */
  userMessage?: string;
  cause?: unknown;
}

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly status: number | undefined;
  readonly userMessage: string | undefined;

  constructor(kind: AppErrorKind, message: string, options: AppErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = 'AppError';
    this.kind = kind;
    this.status = options.status;
    this.userMessage = options.userMessage;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

const DEFAULT_MESSAGES: Record<AppErrorKind, string> = {
  network: 'No connection. Check your internet and try again.',
  timeout: 'The server took too long to answer. Try again in a minute.',
  http: 'Something went wrong on our side. Try again in a minute.',
  not_found: 'We could not find that.',
  validation: 'We received an unexpected answer from the server. Try again later.',
  unavailable: 'This feature is not available yet.',
  unknown: 'Something went wrong. Try again.',
};

/** A message that never leaks internals. */
export function toUserMessage(error: unknown, fallback?: string): string {
  if (isAppError(error)) return error.userMessage ?? fallback ?? DEFAULT_MESSAGES[error.kind];
  return fallback ?? DEFAULT_MESSAGES.unknown;
}
