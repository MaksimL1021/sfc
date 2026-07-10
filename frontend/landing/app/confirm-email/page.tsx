import { Suspense } from 'react';

import type { Metadata } from 'next';

import { ConfirmEmailClient } from '@/components/auth/ConfirmEmailClient';

export const metadata: Metadata = { title: 'Смена почты, SFC' };

export default function ConfirmEmailPage() {
  return (
    <Suspense>
      <ConfirmEmailClient />
    </Suspense>
  );
}
