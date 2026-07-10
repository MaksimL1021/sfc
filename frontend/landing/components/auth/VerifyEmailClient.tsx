'use client';

import { useSearchParams } from 'next/navigation';

import { verifyEmail } from '@/lib/auth-api';

import { VerifyTokenPanel } from './VerifyTokenPanel';

/** Registration email verification: confirms the account from the emailed token. */
export function VerifyEmailClient() {
  const token = useSearchParams().get('token');
  return (
    <VerifyTokenPanel
      token={token}
      action={verifyEmail}
      copy={{
        pendingTitle: 'Подтверждаем почту',
        successTitle: 'Почта подтверждена',
        successText: 'Аккаунт активирован. Теперь можно войти.',
        errorTitle: 'Ссылка недействительна',
      }}
    />
  );
}
