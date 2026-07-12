'use client';

import { useState } from 'react';

import { type BuyState, type Course } from '@/lib/courses';
import type { PaymentKind } from '@/lib/types';

import { PurchaseModal } from './PurchaseModal';
import styles from './PrimaryCta.module.css';

/**
 * The page's single primary action. ONE intent per state, repeated identically
 * across hero / pricing / final CTA (no synonyms). Tapping «Купить» opens the
 * pre-purchase window (tariff → T-Bank SBP); `kind` pre-selects this panel's tariff
 * so the window is a one-tap confirm before the QR. Not signed in → the window's
 * pay action sends the user to /login. Once paid, the page flips to the owner state.
 */
export function PrimaryCta({
  course,
  state,
  kind = 'full',
  className = '',
  variant = 'primary',
}: {
  course: Course;
  state: BuyState;
  /** Which tariff this button pre-selects (flagship: full vs monthly). */
  kind?: PaymentKind;
  className?: string;
  /** 'bare' skips the colour class so the caller can theme it (e.g. the pricing swap). */
  variant?: 'primary' | 'white' | 'bare';
}) {
  const [open, setOpen] = useState(false);

  const color = variant === 'bare' ? '' : `btn-${variant}`;
  const cls = `btn ${color} ${className}`.replace(/\s+/g, ' ').trim();

  if (state === 'soon') {
    return (
      <button type="button" className={cls} disabled>
        Купить
      </button>
    );
  }

  if (state === 'owner') {
    // Кабинет ещё заглушка — «Продолжить» пока ведёт в никуда.
    return (
      <a href="#" className={cls}>
        Продолжить
      </a>
    );
  }

  return (
    <span className={styles.wrap}>
      <button type="button" className={cls} onClick={() => setOpen(true)}>
        Купить
      </button>
      <PurchaseModal
        course={course}
        open={open}
        onClose={() => setOpen(false)}
        initialKind={kind}
      />
    </span>
  );
}
