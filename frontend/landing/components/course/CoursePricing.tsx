import { Reveal } from '@/components/common/Reveal';
import { formatPrice, type BuyState, type Course } from '@/lib/courses';

import { CheckerFan } from './accents';
import { PrimaryCta } from './PrimaryCta';
import { SectionHead } from './SectionHead';
import styles from './CoursePricing.module.css';

/**
 * «Тарифы и оплата» — asymmetric ШАД composition. «Разом» is a green hero (huge
 * price + white buy button + a white checker-fan bled off the right), «Помесячно»
 * a clean white panel. Hovering the monthly panel swaps the two colour schemes
 * (pure CSS via :has()) and the fan "continues" across the gap onto whichever panel
 * turned green. One buy intent. Owner sees a full-width access panel; «soon»
 * disables the button. The green hero is the page's single deliberate colour-block.
 */
export function CoursePricing({ course, state }: { course: Course; state: BuyState }) {
  if (state === 'owner') {
    return (
      <section className={styles.pricing}>
        <Reveal className="container">
          <SectionHead>Тарифы и оплата</SectionHead>
          <div className={styles.hero}>
            <CheckerFan pattern={course.pattern} className={styles.fanHero} />
            <div className={styles.heroInner}>
              <span className={styles.tag}>Твой доступ</span>
              <div className={styles.ownedTitle}>Ты уже на курсе</div>
              <p className={styles.heroSub}>
                Доступ открыт до {course.accessUntil}. Возвращайся и продолжай с того места, где
                остановился.
              </p>
              <div className={styles.heroAction}>
                <PrimaryCta state={state} variant="bare" className={`btn-lg ${styles.buyBtn}`} />
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    );
  }

  return (
    <section className={styles.pricing}>
      <Reveal className="container">
        <SectionHead>Тарифы и оплата</SectionHead>

        <div className={styles.grid}>
          {/* Разом — green by default; schemes swap while the monthly panel is hovered */}
          <div className={styles.hero}>
            <CheckerFan pattern={course.pattern} className={styles.fanHero} />
            <div className={styles.heroInner}>
              <span className={styles.tag}>Разом</span>
              <div className={styles.heroPrice}>{formatPrice(course.priceFull)}</div>
              <p className={styles.heroSub}>Один платёж, полный доступ до {course.closesAt}.</p>
              <p className={styles.heroValue}>Никаких ежемесячных списаний и продлений.</p>
              <div className={styles.heroAction}>
                <PrimaryCta state={state} variant="bare" className={`btn-lg ${styles.buyBtn}`} />
                {state === 'soon' && (
                  <span className={styles.soonNote}>Продажи скоро откроются</span>
                )}
              </div>
            </div>
          </div>

          {/* Помесячно — white by default; turns green and grows the fan on hover */}
          <div className={styles.alt}>
            <CheckerFan pattern={course.pattern} className={styles.fanAlt} />
            <div className={styles.altInner}>
              <span className={styles.tag}>Помесячно</span>
              <div className={styles.altPrice}>{formatPrice(course.priceInstallment)}</div>
              <p className={styles.altSub}>Оплата по месяцам, доступ до {course.closesAt}.</p>
              <p className={styles.altValue}>Без автосписаний, отмена в любой момент.</p>
              <div className={styles.heroAction}>
                <PrimaryCta state={state} variant="bare" className={`btn-lg ${styles.buyBtn}`} />
              </div>
            </div>
          </div>

          {/* flight puck: the CTA gathers into a point that flies across (no line)
              and blooms on the other side — forward on hover, back on un-hover */}
          <span className={styles.puck} aria-hidden="true" />
        </div>
      </Reveal>
    </section>
  );
}
