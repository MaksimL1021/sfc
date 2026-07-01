import type { BuyState } from '@/lib/courses';

/**
 * The page's single primary action — ONE intent, ONE label per state, repeated
 * identically in hero / pricing / final CTA (no synonyms). Purchase flow is not
 * wired yet, so links are placeholders (`#`), mirroring the catalogue card.
 */
export function PrimaryCta({
  state,
  className = '',
  variant = 'primary',
}: {
  state: BuyState;
  className?: string;
  /** 'bare' skips the colour class so the caller can theme it (e.g. the pricing swap). */
  variant?: 'primary' | 'white' | 'bare';
}) {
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
    return (
      <a href="#" className={cls}>
        Продолжить
      </a>
    );
  }
  return (
    <a href="#" className={cls}>
      Купить
    </a>
  );
}
