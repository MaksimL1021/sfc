import { Reveal } from '@/components/common/Reveal';
import { formatPrice, type BuyState, type Course } from '@/lib/courses';

import { SectionHead } from './SectionHead';
import styles from './CoursePricing.module.css';

/**
 * «Тарифы и оплата» — pure price витрина: two options in one bordered, rectangular
 * hairline box (like the home «Коротко о главном» grid) with a filled green tag +
 * big price per column. No buy button here — the purchase action lives in the
 * final CTA below. Owner sees access status instead of prices.
 */
export function CoursePricing({ course, state }: { course: Course; state: BuyState }) {
  return (
    <section className={styles.pricing}>
      <Reveal className="container">
        <SectionHead>Тарифы и оплата</SectionHead>

        {state === 'owner' ? (
          <div className={styles.owned}>
            <p className={styles.ownedText}>У тебя есть доступ до {course.accessUntil}.</p>
          </div>
        ) : (
          <div className={styles.box}>
            <div className={styles.cell}>
              <span className={styles.tag}>разовая</span>
              <div className={styles.price}>{formatPrice(course.priceFull)}</div>
              <p className={styles.desc}>Один платёж — доступ до даты закрытия курса.</p>
            </div>
            <div className={styles.cell}>
              <span className={styles.tag}>помесячно</span>
              <div className={styles.price}>{formatPrice(course.priceInstallment)}</div>
              <p className={styles.desc}>
                Платишь по месяцам вручную, без автосписаний — продлеваешь сам, не дальше даты
                закрытия.
              </p>
            </div>
          </div>
        )}
      </Reveal>
    </section>
  );
}
