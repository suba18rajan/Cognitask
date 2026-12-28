export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface User {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

/** GET /auth/me returns this shape too, but with empty tokens. */
export interface AuthResponse extends User {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAtUtc: string;
}

export interface LogoutResponse {
  message: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAtUtc: string;
  user: User;
}
