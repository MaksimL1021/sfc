'use client';

/**
 * Buy / renew action shared by the course page and the profile. SBP is asynchronous:
 * `start` registers a pending payment and hands back a QR (`intent`); the caller shows
 * the QR modal while the hook polls the payment status until it settles. On `paid` we
 * refresh the auth context's access grants so the UI flips to owned. Not signed in →
 * send the user to /login.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ApiError } from './api';
import { getAccessToken } from './auth-api';
import { useAuth } from './auth';
import { createPayment, getPayment } from './payment-api';
import type { PaymentIntent, PaymentKind } from './types';

/** idle → creating → awaiting (QR shown, polling) → paid | failed. */
export type PurchasePhase = 'idle' | 'creating' | 'awaiting' | 'paid' | 'failed';

const POLL_INTERVAL_MS = 3000;
// SBP QRs expire after a few minutes; stop polling and show a timeout after this.
const POLL_TIMEOUT_MS = 5 * 60 * 1000;

export interface Purchase {
  /** The pending payment + QR, set once `start` succeeds (drives the modal). */
  intent: PaymentIntent | null;
  phase: PurchasePhase;
  error: string | null;
  /** Begin a purchase/renewal. `${courseId}:${kind}` identifies the in-flight buy. */
  start: (courseId: string, kind: PaymentKind) => Promise<void>;
  /** Close the flow (dismiss the modal / clear an error). */
  reset: () => void;
}

export function usePurchase(): Purchase {
  const { isAuthed, refreshAccess } = useAuth();
  const router = useRouter();
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [phase, setPhase] = useState<PurchasePhase>('idle');
  const [error, setError] = useState<string | null>(null);
  const deadlineRef = useRef<number>(0);

  const reset = useCallback(() => {
    setIntent(null);
    setPhase('idle');
    setError(null);
  }, []);

  const start = useCallback(
    async (courseId: string, kind: PaymentKind): Promise<void> => {
      const token = getAccessToken();
      if (!isAuthed || token === null) {
        router.push('/login');
        return;
      }
      setError(null);
      setPhase('creating');
      try {
        const created = await createPayment(token, courseId, kind);
        setIntent(created);
        deadlineRef.current = Date.now() + POLL_TIMEOUT_MS;
        setPhase('awaiting');
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Не удалось создать платёж');
        setPhase('failed');
      }
    },
    [isAuthed, router],
  );

  // Poll the payment status while the QR is shown; flip the UI when it settles.
  useEffect(() => {
    if (phase !== 'awaiting' || intent === null) return;
    let active = true;
    const timer = setInterval(async () => {
      const token = getAccessToken();
      if (token === null) return;
      if (Date.now() > deadlineRef.current) {
        if (active) {
          setError('Время оплаты истекло. Попробуй ещё раз.');
          setPhase('failed');
        }
        return;
      }
      try {
        const payment = await getPayment(token, intent.id);
        if (!active) return;
        if (payment.status === 'paid') {
          await refreshAccess();
          if (active) setPhase('paid');
        } else if (payment.status === 'failed') {
          setError('Платёж отклонён. Попробуй ещё раз.');
          setPhase('failed');
        }
      } catch {
        // transient — keep polling until the deadline
      }
    }, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [phase, intent, refreshAccess]);

  return { intent, phase, error, start, reset };
}
