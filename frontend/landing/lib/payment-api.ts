/** Payment API calls (payment service). Authed — takes the access token. */
import { apiFetch } from './api';
import type { Payment, PaymentKind } from './types';

/** Buy or renew a course. Mock flow: succeeds immediately and grants access. */
export function createPayment(
  token: string,
  courseId: string,
  kind: PaymentKind,
): Promise<Payment> {
  return apiFetch<Payment>('/payments', {
    method: 'POST',
    token,
    body: { course_id: courseId, kind },
  });
}

/** The current user's purchase history, newest first. */
export function getPaymentHistory(token: string): Promise<Payment[]> {
  return apiFetch<Payment[]>('/payments/me', { token });
}
