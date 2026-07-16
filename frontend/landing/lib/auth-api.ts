/** Auth API calls + token storage (localStorage). */
import { apiFetch } from './api';
import type { TokenPair, User } from './types';

const ACCESS_KEY = 'sfc_access_token';
const REFRESH_KEY = 'sfc_refresh_token';

export interface RegisterInput {
  email: string;
  password: string;
  full_name: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function storeTokens(tokens: TokenPair): void {
  window.localStorage.setItem(ACCESS_KEY, tokens.access_token);
  window.localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
}

export function clearTokens(): void {
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

export function registerUser(input: RegisterInput): Promise<User> {
  return apiFetch<User>('/auth/register', { method: 'POST', body: input });
}

export function loginRequest(input: LoginInput): Promise<TokenPair> {
  return apiFetch<TokenPair>('/auth/login', { method: 'POST', body: input });
}

export function fetchMe(token: string): Promise<User> {
  return apiFetch<User>('/auth/me', { token });
}

/** Confirm the account with the six-digit code from the registration email. */
export function verifyEmailCode(email: string, code: string): Promise<{ detail: string }> {
  return apiFetch<{ detail: string }>('/auth/verify', { method: 'POST', body: { email, code } });
}

/** Ask auth to send the verification email again (silent if already verified). */
export function resendVerification(email: string): Promise<{ detail: string }> {
  return apiFetch<{ detail: string }>('/auth/resend-verification', {
    method: 'POST',
    body: { email },
  });
}

/** Ask auth to email a password-reset code (silent if the account is unknown). */
export function forgotPassword(email: string): Promise<{ detail: string }> {
  return apiFetch<{ detail: string }>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

/** Set a new password using the six-digit code from the reset email. */
export function resetPassword(
  email: string,
  code: string,
  newPassword: string,
): Promise<{ detail: string }> {
  return apiFetch<{ detail: string }>('/auth/reset-password', {
    method: 'POST',
    body: { email, code, new_password: newPassword },
  });
}

export function refreshRequest(refreshToken: string): Promise<TokenPair> {
  return apiFetch<TokenPair>('/auth/refresh', {
    method: 'POST',
    body: { refresh_token: refreshToken },
  });
}
