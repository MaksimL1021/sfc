'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { resendVerification } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';

import styles from './AuthForm.module.css';

type Mode = 'login' | 'register';

const COPY = {
  login: {
    title: 'Вход',
    subtitle: 'Войдите, чтобы продолжить обучение.',
    submit: 'Войти',
    switchText: 'Нет аккаунта?',
    switchHref: '/register',
    switchLink: 'Зарегистрироваться',
  },
  register: {
    title: 'Регистрация',
    subtitle: 'Создайте аккаунт, чтобы начать.',
    submit: 'Создать аккаунт',
    switchText: 'Уже есть аккаунт?',
    switchHref: '/login',
    switchLink: 'Войти',
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { login, register } = useAuth();
  const copy = COPY[mode];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Set after a successful registration: we show a "check your inbox" panel
  // instead of redirecting, because login is blocked until the email is verified.
  const [registered, setRegistered] = useState(false);
  // Set when login fails specifically because the email is not verified yet.
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resent, setResent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNeedsVerification(false);
    if (mode === 'register' && password !== confirmPassword) {
      setError('Пароли не совпадают.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({ email, password, full_name: fullName });
        setRegistered(true);
      } else {
        await login({ email, password });
        router.push('/courses');
      }
    } catch (err) {
      if (mode === 'login' && err instanceof ApiError && err.status === 403) {
        setNeedsVerification(true);
      }
      setError(err instanceof ApiError ? err.message : 'Что-то пошло не так. Попробуйте ещё раз.');
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setResent(false);
    try {
      await resendVerification(email);
    } finally {
      // Silent by design on the backend, so always confirm to the user.
      setResent(true);
    }
  }

  if (registered) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>Проверьте почту</h1>
          <p className={styles.subtitle}>
            Мы отправили письмо со ссылкой для подтверждения на <strong>{email}</strong>. Перейдите
            по ссылке, чтобы активировать аккаунт и войти.
          </p>
          <button
            type="button"
            className={`btn btn-outline ${styles.submit}`}
            onClick={handleResend}
          >
            Отправить письмо ещё раз
          </button>
          {resent && (
            <p className={styles.hint}>
              Готово. Если аккаунт ещё не подтверждён, письмо ушло снова.
            </p>
          )}
          <p className={styles.switch}>
            Подтвердили почту? <Link href="/login">Войти</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className={styles.field}>
              <label htmlFor="full_name">Имя</label>
              <input
                id="full_name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="password">Пароль</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {mode === 'login' && (
            <p className={styles.forgot}>
              <Link href="/forgot-password">Забыли пароль?</Link>
            </p>
          )}
          {mode === 'register' && (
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
          )}

          {error && <div className={styles.error}>{error}</div>}

          {needsVerification && (
            <div className={styles.resend}>
              <button type="button" className={styles.linkBtn} onClick={handleResend}>
                Отправить письмо для подтверждения ещё раз
              </button>
              {resent && <span className={styles.hint}>Письмо отправлено.</span>}
            </div>
          )}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting}
          >
            {submitting ? 'Подождите…' : copy.submit}
          </button>
        </form>

        <p className={styles.switch}>
          {copy.switchText} <Link href={copy.switchHref}>{copy.switchLink}</Link>
        </p>
      </div>
    </div>
  );
}
