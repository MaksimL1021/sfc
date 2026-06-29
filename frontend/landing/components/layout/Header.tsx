'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useAuth } from '@/lib/auth';

import styles from './Header.module.css';

const NAV = [
  { href: '/', label: 'Главная' },
  { href: '/courses', label: 'Курсы' },
  { href: '/#footer', label: 'Контакты' },
];

export function Header() {
  const pathname = usePathname();
  const { isAuthed } = useAuth();

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <nav className={styles.nav}>
          {NAV.map((item) => {
            const isActive = item.href === '/' ? pathname === '/' : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={isActive ? styles.active : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.account}>
          {isAuthed ? (
            <>
              <Link href="/courses" className={styles.login}>
                Профиль
              </Link>
              <Link href="/" className={styles.login}>
                Выйти
              </Link>
            </>
          ) : (
            <>
              <Link href="/" className={styles.login}>
                Войти
              </Link>
              <button type="button" className="btn btn-primary btn-sm">
                Регистрация
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
