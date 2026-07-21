'use client';

import { useEffect, useRef, useState } from 'react';

import {
  routeTiers,
  tierCount,
  allBlocks,
  isBlockDone,
  itemId,
  type RouteBlock,
} from '@/lib/plan-data';
import { getCard } from '@/lib/numbers-data';

import styles from './RouteVariants.module.css';

/**
 * Маршрут: блоки-номера в финальном порядке, сгруппированы в тиры целевого балла.
 * Слева колонка кружков (порядковый номер), соединённых ОДНОЙ сплошной линией через
 * весь маршрут, в том числе через разделители баллов. На карточке работы в два
 * столбика (классные/домашние), каждая КР/ДЗ отдельной строкой с галочкой справа.
 * «Номер пройден» вычисляется (все КР и ДЗ отмечены) → кружок заливается зелёным.
 */

type BlockProps = {
  done: Set<string>;
  onToggle: (id: string) => void;
};

/** Цвет тира по сложности (под палитру сайта): 65+ синий … 95+ бордовый. */
const TIER_COLOR: Record<string, string> = {
  '65': '#2a5a8a',
  '75': '#276a45',
  '85': '#9c561f',
  '95': '#7a2230',
};

export function RouteVariants({ done, onToggle }: BlockProps) {
  const tiers = routeTiers();
  const doneCount = allBlocks().reduce((a, x) => a + (isBlockDone(x, done) ? 1 : 0), 0);

  // Единый спайн: линия от центра первого кружка до центра последнего, поверх/под
  // всеми тирами (значит проходит и через разделители). Считаем позиции замером,
  // чтобы линия была непрерывной при любой высоте карточек.
  const routeRef = useRef<HTMLDivElement>(null);
  const [spine, setSpine] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    const routeEl = routeRef.current;
    if (!routeEl) return;
    const measure = () => {
      const nodes = routeEl.querySelectorAll<HTMLElement>('[data-node]');
      if (nodes.length < 2) {
        setSpine(null);
        return;
      }
      const base = routeEl.getBoundingClientRect().top;
      const first = nodes[0].getBoundingClientRect();
      const last = nodes[nodes.length - 1].getBoundingClientRect();
      const top = first.top - base + first.height / 2;
      const bottom = last.top - base + last.height / 2;
      setSpine({ top, height: Math.max(0, bottom - top) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(routeEl);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  let seq = 0;

  return (
    <div className={styles.route} ref={routeRef}>
      {spine ? (
        <span
          className={styles.spine}
          style={{ top: spine.top, height: spine.height }}
          aria-hidden="true"
        />
      ) : null}
      {tiers.map((t) => {
        const reached = doneCount >= tierCount(t.score);
        return (
          <div
            key={t.score}
            className={styles.tier}
            style={{ '--tier-color': TIER_COLOR[t.score] } as React.CSSProperties}
          >
            <div className={`${styles.tierHead}${reached ? ` ${styles.tierHeadOn}` : ''}`}>
              <span className={styles.hair} aria-hidden="true" />
              <span className={styles.tierText}>
                {t.score}+{reached ? <span className="sr-only"> (достигнуто)</span> : null}
              </span>
              <span className={styles.hair} aria-hidden="true" />
            </div>
            {t.blocks.map((block) => {
              seq += 1;
              return (
                <Row
                  key={block.id}
                  seq={seq}
                  block={block}
                  done={done}
                  onToggle={onToggle}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** Строка-блок: кружок с порядковым номером + карточка с работами в два столбика. */
function Row({
  seq,
  block,
  done,
  onToggle,
}: {
  seq: number;
  block: RouteBlock;
  done: Set<string>;
  onToggle: (id: string) => void;
}) {
  const card = getCard(block.id);
  const label = card?.label ?? `№${block.id}`;
  const topic = card?.topic ?? '';
  const blockDone = isBlockDone(block, done);

  return (
    <div className={styles.rowWrap}>
      <span
        className={`${styles.node}${blockDone ? ` ${styles.nodeDone}` : ''}`}
        data-node
        aria-hidden="true"
      >
        {seq}
      </span>
      <div className={`${styles.card}${blockDone ? ` ${styles.cardDone}` : ''}`}>
        <div className={styles.cardTop}>
          <span className={styles.cardN}>{label}</span>
          {topic ? <span className={styles.topic}>{topic}</span> : null}
        </div>
        <div className={styles.cols}>
          <div className={styles.col}>
            {Array.from({ length: block.kr }, (_, i) => (
              <WorkRow
                key={`kr-${i}`}
                word="Классная работа"
                index={i}
                count={block.kr}
                name={block.themes[i]}
                id={itemId(block.id, 'kr', i)}
                checked={done.has(itemId(block.id, 'kr', i))}
                onToggle={onToggle}
              />
            ))}
          </div>
          <div className={styles.col}>
            {Array.from({ length: block.dz }, (_, i) => (
              <WorkRow
                key={`dz-${i}`}
                word="Домашняя работа"
                index={i}
                count={block.dz}
                name={block.themes[i]}
                id={itemId(block.id, 'dz', i)}
                checked={done.has(itemId(block.id, 'dz', i))}
                onToggle={onToggle}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Строка одной работы: подпись слева, галочка справа. Если у работы есть название
 * темы — дописываем его; иначе для нескольких работ ставится порядковый номер. */
function WorkRow({
  word,
  index,
  count,
  id,
  checked,
  onToggle,
  name,
}: {
  word: string;
  index: number;
  count: number;
  id: string;
  checked: boolean;
  onToggle: (id: string) => void;
  name?: string;
}) {
  const text = name ? word : count > 1 ? `${word} ${index + 1}` : word;
  return (
    <label className={`${styles.work}${checked ? ` ${styles.workOn}` : ''}`}>
      <span className={styles.workText}>
        <span className={styles.workType}>{text}</span>
        {name ? <span className={styles.workName}> · {name}</span> : null}
      </span>
      <input type="checkbox" checked={checked} onChange={() => onToggle(id)} />
      <span className={styles.box} aria-hidden="true">
        <svg className={styles.check} viewBox="0 0 24 24" fill="none">
          <path
            className={styles.checkPath}
            pathLength={1}
            d="M6 12.5 L10 16.5 L18 7.5"
            stroke="#fff"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}
