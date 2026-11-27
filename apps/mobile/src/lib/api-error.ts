/**
 * Every failure reaches the screens as a code (`NOT_AUTHENTICATED`, `LOCATION_DENIED`…) and is
 * turned into words in one place (error-messages).
 */
export class ApiError extends Error {
  readonly code: string;

  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = 'ApiError';
    this.code = code;
  }
}

export const isApiError = (error: unknown, code?: string): error is ApiError =>
  error instanceof ApiError && (code === undefined || error.code === code);
