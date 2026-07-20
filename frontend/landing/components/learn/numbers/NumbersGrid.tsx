'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';

import { CARDS, cardFaceStats, progressPct } from '@/lib/numbers-data';

import { NumberArt } from './NumberArt';
import styles from './NumbersGrid.module.css';

/**
 * Сетка номеров — стартовый экран раздела «Номера» (Confluence «Под ключ · Сетка
 * номеров»). 27 номеров ЕГЭ, где 19–21 схлопнуты в одну карточку → 25 карточек.
 * Слитная сетка прямоугольников (общие 1px линии, без промежутков): сверху номер
 * слева и тематический рисунок под номер справа, ниже тема, снизу во всю ширину
 * статистика по граням (КР/ДЗ/Повт/NEW, задачи solved/total столбиками, цифры
 * сбоку от столбика). Карточка — только переход внутрь номера. Пустые ячейки
 * добивают последний ряд, чтобы прямоугольник оставался ровным на любой ширине.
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
  const gridRef = useRef<HTMLElement | null>(null);
  const [cols, setCols] = useState(5);

  // Сколько колонок сейчас (зависит от ширины) — чтобы добить последний ряд пустыми
  // ячейками и не оставить «дырку» в слитной сетке.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const update = () => {
      const n = getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;
      setCols(n || 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fillers = (cols - (CARDS.length % cols)) % cols;

  return (
    <div className={styles.page}>
      <div className="container">
        <nav ref={gridRef} className={styles.grid} aria-label="Сетка номеров">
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
                    <span className={styles.bar}>
                      <span
                        className={styles.barFill}
                        style={{ height: `${progressPct(f.solved, f.total)}%` }}
                      />
                    </span>
                    <span className={styles.statText}>
                      <span className={styles.statLabel}>{f.short}</span>
                      <span className={styles.statVal}>
                        {f.solved}/{f.total}
                      </span>
                    </span>
                  </span>
                ))}
              </div>
            </Link>
          ))}

          {Array.from({ length: fillers }).map((_, i) => (
            <span key={`filler-${i}`} className={styles.filler} aria-hidden="true" />
          ))}
        </nav>
      </div>
    </div>
  );
}
