import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, ApiErrorBody } from '../models/api-error.model';

const FALLBACK_MESSAGES: Record<number, string> = {
  0: 'Cannot reach the API. Check that it is running and that its HTTPS certificate is trusted.',
  400: 'The request was invalid.',
  401: 'Your session is not valid. Please sign in again.',
  403: 'You do not have permission to do that.',
  404: 'The requested item was not found.',
  429: 'Too many requests. Wait a minute and try again.',
};

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (!(error instanceof HttpErrorResponse)) {
    return new ApiError(-1, 'Something went wrong. Please try again.');
  }

  // 401 challenges, 429 and unmatched routes come back with an empty body.
  const body = error.error as Partial<ApiErrorBody> | null;
  const fieldErrors = body?.errors ?? {};
  const details = Object.values(fieldErrors).flat().join(' ');
  const message =
    details ||
    (error.status !== 0 && body?.message) ||
    FALLBACK_MESSAGES[error.status] ||
    'Something went wrong. Please try again.';

  return new ApiError(error.status, message, fieldErrors);
}
