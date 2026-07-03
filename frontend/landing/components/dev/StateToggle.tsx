'use client';

import { useAuth } from '@/lib/auth';
import type { AccessState } from '@/lib/courses';

import styles from './StateToggle.module.css';

const OPTIONS: { value: AccessState; label: string }[] = [
  { value: 'none', label: 'Без курсов' },
  { value: 'active', label: 'С курсами' },
  { value: 'expired', label: 'Доступ истёк' },
];

/**
 * Dev preview for the authed course states (без покупок / доступ активен /
 * доступ истёк). Guest/authed is now driven by the real session, so this only
 * shows when logged in and will be removed once a courses/access service
 * provides real ownership.
 */
export function StateToggle() {
  const { isAuthed, coursesPreview, setCoursesPreview } = useAuth();
  if (!isAuthed) return null;

  return (
    <div className={styles.toggle} aria-label="Предпросмотр состояний курсов">
      <span className={styles.label}>Курсы (превью):</span>
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={coursesPreview === option.value ? styles.active : undefined}
          onClick={() => setCoursesPreview(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
