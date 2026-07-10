'use client';

import { useSearchParams } from 'next/navigation';

import { confirmEmailChange } from '@/lib/user-api';

import { VerifyTokenPanel } from './VerifyTokenPanel';

/** Email-change confirmation: applies the pending new address from the token. */
export function ConfirmEmailClient() {
  const token = useSearchParams().get('token');
  return (
    <VerifyTokenPanel
      token={token}
      action={confirmEmailChange}
      copy={{
        pendingTitle: 'Меняем почту',
        successTitle: 'Почта обновлена',
        successText: 'Новый адрес привязан к аккаунту. Входите с ним в следующий раз.',
        errorTitle: 'Ссылка недействительна',
      }}
    />
  );
}
