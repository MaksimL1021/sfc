/** Payment API calls (payment service). Authed — takes the access token. */
import { apiFetch } from './api';
import type { Payment, PaymentIntent, PaymentKind } from './types';

/** Start an SBP purchase or renewal. Returns the pending payment + QR to pay it;
 * access is granted only once the payment is confirmed (poll `getPayment`). */
export function createPayment(
  token: string,
  courseId: string,
  kind: PaymentKind,
): Promise<PaymentIntent> {
  return apiFetch<PaymentIntent>('/payments', {
    method: 'POST',
    token,
    body: { course_id: courseId, kind },
  });
}

/** Poll one payment's current status (drives confirmation as a webhook fallback). */
export function getPayment(token: string, id: string): Promise<Payment> {
  return apiFetch<Payment>(`/payments/${id}`, { token });
}

/** The current user's purchase history, newest first. */
export function getPaymentHistory(token: string): Promise<Payment[]> {
  return apiFetch<Payment[]>('/payments/me', { token });
}
