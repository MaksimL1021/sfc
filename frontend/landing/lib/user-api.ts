/** Profile API calls (user service). All authed calls take the access token. */
import { apiFetch } from './api';
import type { User } from './types';

/** Update the display name. Returns the refreshed profile. */
export function updateName(token: string, fullName: string): Promise<User> {
  return apiFetch<User>('/users/me', {
    method: 'PATCH',
    token,
    body: { full_name: fullName },
  });
}

/** Request an email change: a confirmation link is sent to the new address. */
export function requestEmailChange(token: string, newEmail: string): Promise<{ detail: string }> {
  return apiFetch<{ detail: string }>('/users/me/email', {
    method: 'POST',
    token,
    body: { new_email: newEmail },
  });
}

/** Confirm an email change from the token in the confirmation email. */
export function confirmEmailChange(token: string): Promise<{ detail: string }> {
  return apiFetch<{ detail: string }>('/users/email/confirm', {
    method: 'POST',
    body: { token },
  });
}
