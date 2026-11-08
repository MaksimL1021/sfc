'use client';

// import Image from 'next/image'; // вернуть вместе с логотипом в шапке (см. ниже)
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useAuth } from '@/lib/auth';

import styles from './Header.module.css';

const NAV = [
  { href: '/', label: 'Главная' },
  { href: '/courses', label: 'Курсы' },
  { href: '/about', label: 'О себе' },
  { href: '/reviews', label: 'Отзывы' },
];

export function Header() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Внутри курса действует своя шапка (CourseHeader), сайтовая скрывается.
  if (pathname.startsWith('/learn/')) return null;

  const onProfile = pathname === '/profile' || pathname.startsWith('/profile/');
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={styles.header} ref={headerRef}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.left}>
          <button
            type="button"
            className={styles.burger}
            aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              aria-hidden="true"
            >
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>

          {/* Логотип временно скрыт (отложен, не удалён) — вернуть можно, раскомментировав блок ниже.
              .brand абсолютно спозиционирован, поэтому на раскладку nav это не влияет. */}
          {/* <Link href="/" className={styles.brand} aria-label="На главную">
            <Image src="/logo.svg" alt="" width={38} height={38} priority />
          </Link> */}

          <nav className={styles.nav}>
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={isActive(item.href) ? styles.active : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className={styles.account}>
          {user ? (
            <Link
              href="/profile"
              className={`${styles.profile}${onProfile ? ` ${styles.profileActive}` : ''}`}
              aria-current={onProfile ? 'page' : undefined}
            >
              <span className={styles.profileName}>{user.full_name}</span>
              <span className={styles.avatar} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="8" r="3.4" />
                  <path d="M5.5 19.5c0-3.4 2.9-5.6 6.5-5.6s6.5 2.2 6.5 5.6" />
                </svg>
              </span>
            </Link>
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

      {menuOpen && (
        <nav id="site-menu" className={styles.menu} aria-label="Меню сайта">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={isActive(item.href) ? styles.menuActive : undefined}
              aria-current={isActive(item.href) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
