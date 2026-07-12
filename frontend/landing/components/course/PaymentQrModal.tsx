'use client';

import { useEffect } from 'react';

import type { Purchase } from '@/lib/use-purchase';

import styles from './PaymentQrModal.module.css';

/**
 * The SBP payment step — the modal body once a tariff is chosen. Driven by the
 * `usePurchase` hook: shows the acquirer's QR while the hook polls, then a success /
 * error state. Rendered inside a caller-provided backdrop (see `PaymentQrModal` for
 * the standalone wrapper and `PurchaseModal` for the tariff-first flow). The QR is an
 * <img> data-URI (an SVG in <img> can't run scripts, so no injection risk); on the
 * terminal states the button calls `onClose` to dismiss the whole flow.
 */
export function PaymentStep({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const { intent, phase, error } = purchase;

  if (phase === 'creating') {
    return (
      <div className={styles.center}>
        <span className={styles.spinner} aria-hidden="true" />
        <p className={styles.note}>Готовим оплату…</p>
      </div>
    );
  }

  if (phase === 'awaiting' && intent !== null) {
    return (
      <>
        <h2 className={styles.title}>Оплата через СБП</h2>
        <p className={styles.sub}>Отсканируй QR приложением банка или оплати на этом устройстве.</p>
        <img
          className={styles.qr}
          src={`data:image/svg+xml;utf8,${encodeURIComponent(intent.qr_svg)}`}
          alt="QR-код для оплаты через СБП"
        />
        <span className={styles.waiting}>
          <span className={styles.spinner} aria-hidden="true" />
          Ждём оплату…
        </span>
        {intent.payment_url && (
          <a
            className="btn btn-outline btn-sm"
            href={intent.payment_url}
            target="_blank"
            rel="noreferrer"
          >
            Открыть в приложении банка
          </a>
        )}
      </>
    );
  }

  if (phase === 'paid') {
    return (
      <div className={styles.center}>
        <span className={`${styles.badge} ${styles.badgeOk}`} aria-hidden="true">
          ✓
        </span>
        <h2 className={styles.title}>Оплата прошла</h2>
        <p className={styles.sub}>Доступ к курсу открыт.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
          Готово
        </button>
      </div>
    );
  }

  if (phase === 'failed') {
    return (
      <div className={styles.center}>
        <span className={`${styles.badge} ${styles.badgeErr}`} aria-hidden="true">
          !
        </span>
        <h2 className={styles.title}>Оплата не прошла</h2>
        <p className={styles.sub}>{error ?? 'Что-то пошло не так.'}</p>
        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
          Закрыть
        </button>
      </div>
    );
  }

  return null;
}

/**
 * Reusable modal backdrop + close chrome. Escape and a backdrop click both close it.
 */
export function ModalShell({
  onClose,
  children,
}: {
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={styles.backdrop} onClick={onClose} role="presentation">
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.close} onClick={onClose} aria-label="Закрыть">
          ×
        </button>
        {children}
      </div>
    </div>
  );
}

/**
 * Standalone SBP payment modal (no tariff step) — used where the tariff is already
 * fixed, e.g. renewing an instalment from the profile. Opens once the purchase leaves
 * the idle phase; closing resets the flow.
 */
export function PaymentQrModal({ purchase }: { purchase: Purchase }) {
  if (purchase.phase === 'idle') return null;
  return (
    <ModalShell onClose={purchase.reset}>
      <PaymentStep purchase={purchase} onClose={purchase.reset} />
    </ModalShell>
  );
}
