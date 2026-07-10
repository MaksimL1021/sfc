/** Profile API calls (user service). All authed calls take the access token. */
import { API_BASE, ApiError, apiFetch } from './api';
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

/**
 * Upload a new avatar (multipart). Not routed through apiFetch because that
 * helper forces a JSON content type; here the browser must set the multipart
 * boundary itself, so we only send the Authorization header.
 */
export async function uploadAvatar(token: string, file: File): Promise<User> {
  const form = new FormData();
  form.append('file', file);

  const response = await fetch(`${API_BASE}/users/me/avatar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const data: unknown = await response.json();
      if (data && typeof data === 'object' && 'detail' in data) {
        detail = String((data as { detail: unknown }).detail);
      }
    } catch {
      /* non-JSON error body — keep statusText */
    }
    throw new ApiError(response.status, detail);
  }

  return (await response.json()) as User;
}
