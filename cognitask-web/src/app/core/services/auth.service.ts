import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import {
  catchError,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiError } from '../models/api-error.model';
import {
  AuthResponse,
  LoginRequest,
  LogoutResponse,
  RefreshTokenRequest,
  RegisterRequest,
  User,
} from '../models/auth.model';
import { NotificationService } from './notification.service';
import { TokenStorageService } from './token-storage.service';

const EXPIRY_MARGIN_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(TokenStorageService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly url = `${environment.apiUrl}/auth`;
  private refresh$: Observable<string> | null = null;

  readonly user = computed<User | null>(() => this.storage.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.storage.session() !== null);

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.url}/register`, request)
      .pipe(tap((response) => this.startSession(response)));
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.url}/login`, request)
      .pipe(tap((response) => this.startSession(response)));
  }

  loadCurrentUser(): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(`${this.url}/me`).pipe(
      tap(({ userId, firstName, lastName, email, role }) => {
        const session = this.storage.read();
        if (session) {
          // Only user fields: /me returns blank tokens.
          this.storage.save({ ...session, user: { userId, firstName, lastName, email, role } });
        }
      }),
    );
  }

  /**
   * Refreshes first if needed, so that the refresh token sent for revocation is the current one.
   * The local session is cleared even if the server call fails.
   */
  logout(): Observable<void> {
    return this.getAccessToken().pipe(
      switchMap(() => {
        const body: RefreshTokenRequest = { refreshToken: this.storage.read()?.refreshToken ?? '' };
        return this.http.post<LogoutResponse>(`${this.url}/logout`, body);
      }),
      map(() => undefined),
      catchError(() => {
        if (this.storage.read()) {
          this.notifications.error('Signed out here, but the server could not be told.');
        }
        return of(undefined);
      }),
      finalize(() => {
        this.storage.clear();
        void this.router.navigate(['/login']);
      }),
    );
  }

  /** A usable access token, refreshed first if it is about to expire (the API allows no skew). */
  getAccessToken(): Observable<string> {
    const session = this.storage.read();
    if (!session) {
      return throwError(() => new ApiError(401, 'Please sign in.'));
    }
    const expiresIn = Date.parse(session.accessTokenExpiresAtUtc) - Date.now();
    return expiresIn > EXPIRY_MARGIN_MS
      ? of(session.accessToken)
      : this.refresh(session.accessToken);
  }

  /** Single-flight: refresh tokens are one-use, so concurrent callers share one request. */
  refresh(staleAccessToken: string): Observable<string> {
    const session = this.storage.read();
    if (!session) {
      return throwError(() => new ApiError(401, 'Please sign in.'));
    }
    if (session.accessToken !== staleAccessToken) {
      return of(session.accessToken);
    }

    if (!this.refresh$) {
      const used = session.refreshToken;
      const body: RefreshTokenRequest = { refreshToken: used };

      this.refresh$ = this.http.post<AuthResponse>(`${this.url}/refresh-token`, body).pipe(
        map((response) => {
          const current = this.storage.read();
          if (!current) {
            throw new ApiError(401, 'Please sign in.');
          }
          if (current.refreshToken !== used) {
            return current.accessToken;
          }
          this.startSession(response);
          return response.accessToken;
        }),
        catchError((error: unknown) => {
          const latest = this.storage.read();
          if (latest && latest.refreshToken !== used) {
            return of(latest.accessToken); // Another tab refreshed first.
          }
          if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
            this.expireSession();
          }
          return throwError(() => error);
        }),
        finalize(() => (this.refresh$ = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.refresh$;
  }

  expireSession(): void {
    if (!this.storage.read()) {
      return;
    }
    this.storage.clear();
    this.notifications.error('Your session expired. Please sign in again.');
    void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }

  private startSession(response: AuthResponse): void {
    const { accessToken, refreshToken, accessTokenExpiresAtUtc, ...user } = response;
    this.storage.save({ accessToken, refreshToken, accessTokenExpiresAtUtc, user });
  }
}
