import { type ReactNode } from 'react';
import Link from 'next/link';

import { CARDS, cardFaceStats, progressPct } from '@/lib/numbers-data';

import { NumberArt } from './NumberArt';
import styles from './NumbersGrid.module.css';

/**
 * Сетка номеров — стартовый экран раздела «Номера» (Confluence «Под ключ · Сетка
 * номеров»). 27 номеров ЕГЭ, где 19–21 схлопнуты в одну карточку → 25 карточек,
 * по 4 в ряд с небольшим зазором. Карточка-прямоугольник: сверху номер слева и
 * тематический рисунок под номер справа, ниже тема, снизу во всю ширину статистика
 * по граням (КР/Повт/ДЗ/NEW строками: полоса заполнения + счётчик работ solved/total
 * справа). Карточка — только переход внутрь номера, контента сама не раскрывает.
 */

/** № как маленький префикс + крупная цифра; для 19–21 ведущая «19» крупно, «–21» хвостом. */
function renderNumber(label: string): ReactNode {
  const raw = label.replace('№', '');
  const dash = raw.indexOf('–');
  if (dash > -1) {
    return (
      <>
        <small>№</small>
        {raw.slice(0, dash)}
        <span className={styles.rtail}>{raw.slice(dash)}</span>
      </>
    );
  }
  return (
    <>
      <small>№</small>
      {raw}
    </>
  );
}

export function NumbersGrid({ courseId }: { courseId: string }) {
  return (
    <div className={styles.page}>
      <div className="container">
        <nav className={styles.grid} aria-label="Сетка номеров">
          {CARDS.map((card) => (
            <Link
              key={card.id}
              href={`/learn/${courseId}/numbers/${card.id}`}
              className={styles.cell}
              aria-label={`${card.label}: ${card.topic}`}
            >
              <div className={styles.top}>
                <span className={styles.num}>
                  <span className={styles.numInner}>{renderNumber(card.label)}</span>
                </span>
                <NumberArt id={card.id} className={styles.art} />
              </div>

              <span className={styles.topic}>{card.topic}</span>

              <div className={styles.stats}>
                {cardFaceStats(card.id).map((f) => (
                  <span key={f.key} className={styles.stat}>
                    <span className={styles.statLabel}>{f.short}</span>
                    <span className={styles.track}>
                      <span
                        className={styles.trackFill}
                        style={{ width: `${progressPct(f.solved, f.total)}%` }}
                      />
                    </span>
                    <span className={styles.statVal}>
                      {f.solved}/{f.total}
                    </span>
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
