'use client';

import { useAuth } from '@/lib/auth';

import styles from './StateToggle.module.css';

/**
 * Dev preview for the authed course states (empty vs owner). Guest/authed is now
 * driven by the real session, so this only shows when logged in and will be
 * removed once a courses/access service provides real ownership.
 */
export function StateToggle() {
  const { isAuthed, hasCourses, setHasCourses } = useAuth();
  if (!isAuthed) return null;

  return (
    <div className={styles.toggle} aria-label="Предпросмотр состояний курсов">
      <span className={styles.label}>Курсы (превью):</span>
      <button
        type="button"
        className={!hasCourses ? styles.active : undefined}
        onClick={() => setHasCourses(false)}
      >
        Без курсов
      </button>
      <button
        type="button"
        className={hasCourses ? styles.active : undefined}
        onClick={() => setHasCourses(true)}
      >
        С курсами
      </button>
    </div>
  );
}
