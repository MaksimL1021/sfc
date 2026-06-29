'use client';

import { useAuth, type AuthState } from '@/lib/auth';

import styles from './StateToggle.module.css';

const OPTIONS: { value: AuthState; label: string }[] = [
  { value: 'guest', label: 'Гость' },
  { value: 'empty', label: 'Без курсов' },
  { value: 'owner', label: 'С курсами' },
];

/** Floating preview switcher for the three UI states. Dev/QA aid only. */
export function StateToggle() {
  const { state, setState } = useAuth();
  return (
    <div className={styles.toggle} aria-label="Предпросмотр состояний">
      <span className={styles.label}>Состояние:</span>
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={state === option.value ? styles.active : undefined}
          onClick={() => setState(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
