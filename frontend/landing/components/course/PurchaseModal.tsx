'use client';

import { formatPrice, hasInstallment, type Course } from '@/lib/courses';
import type { PaymentKind } from '@/lib/types';
import { usePurchase } from '@/lib/use-purchase';

import { ModalShell, PaymentStep } from './PaymentQrModal';
import styles from './PurchaseModal.module.css';

interface Tariff {
  kind: PaymentKind;
  name: string;
  price: string;
  note: string;
}

/** Tariffs offered for a course, optionally narrowed to a pre-picked one. Instalment
 * exists only on the flagship (`hasInstallment`); everyone gets the yearly option. */
function tariffsFor(course: Course, only?: PaymentKind): Tariff[] {
  const tariffs: Tariff[] = [];
  if (only === undefined || only === 'full') {
    tariffs.push({
      kind: 'full',
      name: 'За год',
      price: formatPrice(course.priceFull),
      note: `Доступ до ${course.closesAt}`,
    });
  }
  if (hasInstallment(course) && (only === undefined || only === 'installment')) {
    tariffs.push({
      kind: 'installment',
      name: 'Помесячно',
      price: `${formatPrice(course.priceInstallment ?? course.priceFull)} / мес`,
      note: 'Доступ на месяц, продление вручную',
    });
  }
  return tariffs;
}

/**
 * Pre-purchase window: pick a tariff (yearly / monthly, depending on the course),
 * then flip to the T-Bank SBP payment step. Opened from the catalogue card and the
 * course page. `initialKind` narrows the choice to one tariff (e.g. a specific pricing
 * panel on the course page) so the step becomes a one-tap confirm before the QR.
 */
export function PurchaseModal({
  course,
  open,
  onClose,
  initialKind,
}: {
  course: Course;
  open: boolean;
  onClose: () => void;
  initialKind?: PaymentKind;
}) {
  const purchase = usePurchase();

  if (!open) return null;

  const close = () => {
    purchase.reset();
    onClose();
  };

  return (
    <ModalShell onClose={close}>
      {purchase.phase === 'idle' ? (
        <>
          <h2 className={styles.title}>Оформление курса</h2>
          <p className={styles.sub}>{course.title}</p>
          <div className={styles.tariffs}>
            {tariffsFor(course, initialKind).map((tariff) => (
              <button
                key={tariff.kind}
                type="button"
                className={styles.tariff}
                onClick={() => purchase.start(course.id, tariff.kind)}
              >
                <span className={styles.tariffName}>{tariff.name}</span>
                <span className={styles.tariffPrice}>{tariff.price}</span>
                <span className={styles.tariffNote}>{tariff.note}</span>
              </button>
            ))}
          </div>
          <p className={styles.foot}>Оплата через СБП, без автосписаний.</p>
        </>
      ) : (
        <PaymentStep purchase={purchase} onClose={close} />
      )}
    </ModalShell>
  );
}
