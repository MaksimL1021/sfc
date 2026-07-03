'use client';

import { useState } from 'react';

import { Reveal } from '@/components/common/Reveal';
import { formatPrice, hasInstallment, type BuyState, type Course } from '@/lib/courses';

import { CheckerFan } from './accents';
import { PrimaryCta } from './PrimaryCta';
import { SectionHead } from './SectionHead';
import styles from './CoursePricing.module.css';

/**
 * «Тарифы и оплата» — asymmetric ШАД composition. «Разом» is a green hero (huge
 * price + white buy button + a white checker-fan bled off the right), «Помесячно»
 * a clean white panel. Pointing at a panel makes it the active (green) one and it
 * STAYS active after the cursor leaves — a sticky selection driven by `active` state,
 * not hover. «Разом» is active on load. Switching swaps the two colour schemes, the
 * fan "continues" across the gap onto whichever panel is green, and the puck flies
 * between the CTAs on the switch. One buy intent. Owner sees a full-width access
 * panel; «soon» disables the button. The green panel is the page's single deliberate
 * colour-block.
 */
export function CoursePricing({ course, state }: { course: Course; state: BuyState }) {
  // Sticky selection: the panel last pointed at stays active even after the cursor
  // leaves. «Разом» (hero) is active on load.
  const [active, setActive] = useState<'hero' | 'alt'>('hero');
  // Gate for the puck's return-flight: it must not play on initial mount (it would
  // fly into the default «Разом» panel unprompted). Armed the first time «Помесячно»
  // is selected; until then the puck carries no animation. See `.armed` in the CSS.
  const [armed, setArmed] = useState(false);
  const gridClassName = [styles.grid, armed && styles.armed, active === 'alt' && styles.altActive]
    .filter(Boolean)
    .join(' ');

  if (state === 'owner') {
    return (
      <section className={styles.pricing}>
        <Reveal className="container">
          <SectionHead underline={false}>Тарифы и оплата</SectionHead>
          <div className={`${styles.hero} ${styles.solo}`}>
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

  // Курс без помесячной оплаты (всё, кроме флагмана «под ключ») — один тариф,
  // поэтому переключателя нет: одна зелёная панель «Разовая» на всю ширину
  // (тот же паттерн, что у панели владельца выше).
  if (!hasInstallment(course)) {
    return (
      <section className={styles.pricing}>
        <Reveal className="container">
          <SectionHead underline={false}>Тарифы и оплата</SectionHead>
          <div className={`${styles.hero} ${styles.solo}`}>
            <CheckerFan pattern={course.pattern} className={styles.fanHero} />
            <div className={styles.heroInner}>
              <span className={styles.tag}>Разовая</span>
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
        </Reveal>
      </section>
    );
  }

  return (
    <section className={styles.pricing}>
      <Reveal className="container">
        <SectionHead underline={false}>Тарифы и оплата</SectionHead>

        <div className={gridClassName}>
          {/* Разом — active (green) on load; pointing at it re-selects it and it sticks */}
          <div className={styles.hero} onPointerEnter={() => setActive('hero')}>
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

          {/* Помесячно — white until selected; pointing at it makes it the active
              panel (green, fan, expanded) and it stays selected after the cursor
              leaves. First selection also arms the puck's return-flight (see `armed`). */}
          <div
            className={styles.alt}
            onPointerEnter={() => {
              setActive('alt');
              setArmed(true);
            }}
          >
            <CheckerFan pattern={course.pattern} className={styles.fanAlt} />
            <div className={styles.altInner}>
              <span className={styles.tag}>Помесячно</span>
              {/* Сюда попадаем только при hasInstallment(course) (ранний return выше),
                  поэтому priceInstallment гарантированно задан. */}
              <div className={styles.altPrice}>{formatPrice(course.priceInstallment!)}</div>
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
