/**
 * Same-origin API base. The gateway (nginx) routes `/api/*` to the backend,
 * so the browser talks to one origin — no CORS, no hardcoded host/port.
 * Override at build time with NEXT_PUBLIC_API_BASE if needed.
 */
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? '/api';

/** Build a full API URL, e.g. apiUrl('/auth/login'). */
export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}
