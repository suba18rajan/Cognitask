import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

const ANONYMOUS_PATHS = ['/auth/login', '/auth/register', '/auth/refresh-token'];

function withToken(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 401;
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const isApi = request.url.startsWith(`${environment.apiUrl}/`);
  if (!isApi || ANONYMOUS_PATHS.some((path) => request.url.endsWith(path))) {
    return next(request);
  }

  const auth = inject(AuthService);
  // Logout carries the refresh token in its body, so replaying it after a refresh is useless.
  const canRetry = !request.url.endsWith('/auth/logout');

  return auth.getAccessToken().pipe(
    switchMap((token) =>
      next(withToken(request, token)).pipe(
        catchError((error: unknown) => {
          if (!canRetry || !isUnauthorized(error)) {
            return throwError(() => error);
          }
          return auth.refresh(token).pipe(
            switchMap((newToken) => next(withToken(request, newToken))),
            catchError((retryError: unknown) => {
              if (isUnauthorized(retryError)) {
                auth.expireSession();
              }
              return throwError(() => retryError);
            }),
          );
        }),
      ),
    ),
  );
};
