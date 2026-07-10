'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { resetPassword } from '@/lib/auth-api';

import styles from './AuthForm.module.css';

export function ResetPasswordForm() {
  const token = useSearchParams().get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Пароли не совпадают.');
      return;
    }
    if (token === null) {
      setError('Ссылка неполная: в ней нет токена.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось сменить пароль. Попробуйте ещё раз.',
      );
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>Пароль обновлён</h1>
          <p className={styles.subtitle}>Теперь можно войти с новым паролем.</p>
          <Link href="/login" className={`btn btn-primary ${styles.submit}`}>
            Войти
          </Link>
        </div>
      </div>
    );
  }

  if (token === null) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>Ссылка недействительна</h1>
          <p className={styles.subtitle}>
            В ссылке нет токена. Откройте письмо и перейдите по ссылке целиком, либо запросите сброс
            заново.
          </p>
          <p className={styles.switch}>
            <Link href="/forgot-password">Запросить ссылку заново</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>Новый пароль</h1>
        <p className={styles.subtitle}>Придумайте новый пароль для входа.</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="password">Новый пароль</label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="confirm_password">Подтвердите пароль</label>
            <input
              id="confirm_password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting}
          >
            {submitting ? 'Подождите…' : 'Сменить пароль'}
          </button>
        </form>

        <p className={styles.switch}>
          <Link href="/login">Вернуться ко входу</Link>
        </p>
      </div>
    </div>
  );
}
