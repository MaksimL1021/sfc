'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';

import { courseHasNumber } from '@/lib/course-profile';
import { CARDS, cardFaceStats, progressPct } from '@/lib/numbers-data';
import { useNumberWorkDone } from '@/lib/use-number-work-done';

import { NumberArt } from './NumberArt';
import styles from './NumbersGrid.module.css';

/**
 * Сетка номеров — стартовый экран раздела «Номера» (Confluence «Под ключ · Сетка
 * номеров»). 27 номеров ЕГЭ, где 19–21 схлопнуты в одну карточку → 25 карточек,
 * по 4 в ряд с небольшим зазором. Карточка-прямоугольник: сверху номер слева и
 * тематический рисунок под номер справа, ниже тема, снизу во всю ширину статистика
 * по граням (КР/Повт/ДЗ/NEW строками: полоса заполнения + счётчик работ solved/total
 * справа). Карточка — только переход внутрь номера, контента сама не раскрывает.
 *
 * Статистика реальная: `useNumberWorkDone` — та же отметка, что и на странице
 * номера (КР/ДЗ через `plan`, Повт/NEW через `works`). Грань без работ (0/0, обычно
 * NEW) — не «пусто», а нечего проходить: полоса рисуется полностью закрашенной,
 * а не пустой.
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
  const { isDone, ready } = useNumberWorkDone(courseId);
  // Курс ведёт не обязательно по всему кодификатору: вторая часть это только 24–27
  // (см. lib/course-profile). Порядок остаётся общим, по возрастанию номера.
  const cards = CARDS.filter((card) => courseHasNumber(courseId, card.id));
  // Короткий набор (до четырёх номеров) выкладываем квадратом 2 на 2 по центру экрана
  // (.pageFew), а не рядом во всю ширину: ряд из четырёх карточек на пустом экране
  // читается обрезком годовой сетки.
  const few = cards.length > 0 && cards.length <= 4;

  return (
    <div
      className={`${styles.page}${few ? ` ${styles.pageFew}` : ''}`}
      style={
        few ? ({ '--cols': String(Math.min(2, cards.length)) } as React.CSSProperties) : undefined
      }
    >
      <div className="container">
        <nav className={styles.grid} aria-label="Сетка номеров" aria-busy={!ready}>
          {cards.map((card) => (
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
                {cardFaceStats(card.id, (face, blockId, i) =>
                  isDone(card.id, face, blockId, i),
                ).map((f) => {
                  // Грани без работ (обычно NEW, 0/0) нечего проходить — полоса
                  // рисуется полностью закрашенной, а не пустой «как будто не начато».
                  const pct = f.total === 0 ? 100 : progressPct(f.solved, f.total);
                  return (
                    <span key={f.key} className={styles.stat}>
                      <span className={styles.statLabel}>{f.short}</span>
                      <span className={styles.track}>
                        <span className={styles.trackFill} style={{ width: `${pct}%` }} />
                      </span>
                      <span className={styles.statVal}>
                        {f.solved}/{f.total}
                      </span>
                    </span>
                  );
                })}
              </div>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
