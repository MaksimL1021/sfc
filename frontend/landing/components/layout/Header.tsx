'use client';

import Image from 'next/image';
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
        <div className={styles.left}>
          <Link href="/" className={styles.brand} aria-label="На главную">
            <Image src="/logo.svg" alt="" width={38} height={38} priority />
          </Link>

          <nav className={styles.nav}>
            {NAV.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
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
        </div>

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
