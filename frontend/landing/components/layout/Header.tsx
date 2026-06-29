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
  const { user, logout } = useAuth();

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
          {user ? (
            <>
              <Link href="/courses" className={styles.login}>
                {user.full_name}
              </Link>
              <button type="button" className={styles.logout} onClick={logout}>
                Выйти
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={styles.login}>
                Войти
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Регистрация
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
