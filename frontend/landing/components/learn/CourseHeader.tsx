'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useAnnouncementsRead } from '@/lib/use-announcements';

import styles from './CourseHeader.module.css';

/**
 * Global course header (sticky, one row) — replaces the site header while inside
 * a course. Spec: Confluence «Навигация курса — шапки». «К курсам» pinned left,
 * «Профиль» pinned right; all six course sections sit together as one group
 * (Избранное/Объявления next to План/Python/…, not a separate right cluster).
 * Active section underlined. The local second row (внутри номера / в Избранном)
 * is a separate, later piece.
 */
export function CourseHeader({ courseId }: { courseId: string }) {
  const pathname = usePathname();
  const base = `/learn/${courseId}`;
  // Зелёный кружок непрочитанного у «Объявлений» — гаснет, когда прочитано всё.
  const { hasUnread } = useAnnouncementsRead(courseId);

  const announcementsHref = `${base}/announcements`;
  const sections = [
    { href: base, label: 'План' },
    { href: `${base}/python`, label: 'Python' },
    { href: `${base}/numbers`, label: 'Номера' },
    { href: `${base}/variants`, label: 'Варианты' },
    { href: `${base}/favorites`, label: 'Избранное' },
    { href: announcementsHref, label: 'Объявления' },
  ];

  const isActive = (href: string) =>
    href === base ? pathname === base : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/courses" className={styles.back}>
          К курсам
        </Link>

        <nav className={styles.sections} aria-label="Разделы курса">
          {sections.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className={isActive(s.href) ? styles.active : undefined}
              aria-current={isActive(s.href) ? 'page' : undefined}
            >
              {s.label}
              {s.href === announcementsHref && hasUnread && (
                <span className={styles.dot} aria-label="Есть непрочитанные" />
              )}
            </Link>
          ))}
        </nav>

        <Link href="/profile" className={styles.profile}>
          Профиль
        </Link>
      </div>
    </header>
  );
}
