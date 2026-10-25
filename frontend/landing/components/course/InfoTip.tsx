'use client';

import { useCallback, useLayoutEffect, useRef } from 'react';

import styles from './InfoTip.module.css';

/** Поле до края экрана, в которое окно подсказки не заходит, px. */
const EDGE = 8;

/**
 * Small «?»-in-a-circle affordance with a popup that appears on hover AND on
 * keyboard focus (accessible — the trigger is a real button; the popup is a
 * `role="tooltip"` sibling shown via `:focus-within`/`:hover`). Used for the
 * год-курс «доступ к интенсиву» нюанс (разовая vs помесячная оплата).
 */
export function InfoTip({
  label,
  children,
  size = 'md',
}: {
  label: string;
  children: string;
  /** `sm` — компактный «?» (не так выделяется в мелком тексте, напр. линейка плана). */
  size?: 'sm' | 'md';
}) {
  const tipRef = useRef<HTMLSpanElement>(null);

  // Окно центрировано над «?» и у края экрана уезжало за него: даже скрытое, оно
  // раздвигало страницу вбок. Меряем его без сдвига и сдвигаем внутрь экрана. Мерить
  // повторяем при наведении и фокусе: раскладка вокруг могла поменяться после загрузки.
  const fit = useCallback(() => {
    const tip = tipRef.current;
    if (!tip) return;
    tip.style.setProperty('--tip-shift', '0px');
    const r = tip.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    let shift = 0;
    if (r.right > width - EDGE) shift = width - EDGE - r.right;
    if (r.left + shift < EDGE) shift = EDGE - r.left;
    tip.style.setProperty('--tip-shift', `${Math.round(shift)}px`);
  }, []);

  useLayoutEffect(() => {
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [fit]);

  return (
    <span className={styles.wrap} onPointerEnter={fit} onFocus={fit}>
      <button
        type="button"
        className={`${styles.trigger}${size === 'sm' ? ` ${styles.triggerSm}` : ''}`}
        aria-label={label}
      >
        <svg className={styles.glyph} viewBox="0 0 16 16" aria-hidden="true">
          <text x="8" y="8" textAnchor="middle" dominantBaseline="central">
            ?
          </text>
        </svg>
      </button>
      <span role="tooltip" className={styles.tip} ref={tipRef}>
        {children}
      </span>
    </span>
  );
}
