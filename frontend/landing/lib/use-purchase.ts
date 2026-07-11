'use client';

/**
 * Buy / renew action shared by the course page and the profile. Mock flow: one
 * call to the payment service, which records the purchase and grants access; on
 * success we refresh the auth context's access grants so the UI flips to owned.
 * Not signed in → send the user to /login.
 */

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ApiError } from './api';
import { getAccessToken } from './auth-api';
import { useAuth } from './auth';
import { createPayment } from './payment-api';
import type { PaymentKind } from './types';

export function usePurchase(): {
  buy: (courseId: string, kind: PaymentKind) => Promise<boolean>;
  /** `${courseId}:${kind}` currently being processed, or null. */
  busy: string | null;
  error: string | null;
} {
  const { isAuthed, refreshAccess } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buy = useCallback(
    async (courseId: string, kind: PaymentKind): Promise<boolean> => {
      const token = getAccessToken();
      if (!isAuthed || token === null) {
        router.push('/login');
        return false;
      }
      setError(null);
      setBusy(`${courseId}:${kind}`);
      try {
        await createPayment(token, courseId, kind);
        await refreshAccess();
        return true;
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Не удалось оформить оплату');
        return false;
      } finally {
        setBusy(null);
      }
    },
    [isAuthed, refreshAccess, router],
  );

  return { buy, busy, error };
}
