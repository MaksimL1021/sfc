'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api';

import styles from './AuthForm.module.css';

type Status = 'pending' | 'success' | 'error' | 'missing';

export interface VerifyCopy {
  pendingTitle: string;
  successTitle: string;
  successText: string;
  errorTitle: string;
}

/**
 * Runs a one-time token action (email verification / email-change confirmation)
 * once on mount and renders the outcome. The ref guard stops React's dev
 * double-render from spending the single-use token twice.
 */
export function VerifyTokenPanel({
  token,
  action,
  copy,
}: {
  token: string | null;
  action: (token: string) => Promise<{ detail: string }>;
  copy: VerifyCopy;
}) {
  const [status, setStatus] = useState<Status>(token ? 'pending' : 'missing');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    action(token)
      .then((result) => {
        setStatus('success');
        setMessage(result.detail);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(
          err instanceof ApiError ? err.message : 'Не удалось подтвердить ссылку. Попробуйте ещё раз.',
        );
      });
  }, [token, action]);

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        {status === 'pending' && (
          <>
            <h1 className={styles.title}>{copy.pendingTitle}</h1>
            <p className={styles.subtitle}>Секунду, проверяем ссылку…</p>
          </>
        )}

        {status === 'success' && (
          <>
            <h1 className={styles.title}>{copy.successTitle}</h1>
            <p className={styles.subtitle}>{copy.successText}</p>
            <Link href="/login" className={`btn btn-primary ${styles.submit}`}>
              Войти
            </Link>
          </>
        )}

        {(status === 'error' || status === 'missing') && (
          <>
            <h1 className={styles.title}>{copy.errorTitle}</h1>
            <p className={styles.subtitle}>
              {status === 'missing'
                ? 'В ссылке нет токена. Откройте письмо и перейдите по ссылке целиком.'
                : message}
            </p>
            <p className={styles.switch}>
              <Link href="/login">Вернуться ко входу</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
