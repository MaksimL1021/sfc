'use client';

import { useState, type ReactNode } from 'react';

import { useFavorites, type FavoriteTask } from '@/lib/favorites';
import { buildTopicTable, numberContent, type Block, type Face } from '@/lib/numbers-data';
import { useWorksDone } from '@/lib/works-done';

import { TaskCard } from './TaskCard';
import styles from './NumberScreen.module.css';

type Ctx = { cardId: string; cardLabel: string; face: Face; faceLabel: string };
type FavApi = { has: (id: string) => boolean; toggle: (fav: FavoriteTask) => void };

const FACE_LABEL: Record<Face, string> = { kr: 'КР', dz: 'ДЗ', new: 'NEW', repeat: 'Повторение' };

/* ── Иконки колонок (Tabler outline, инлайн — без внешних зависимостей) ──────── */
const svgBase = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
function IconPencil() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M4 20h4l10.5 -10.5a2.83 2.83 0 1 0 -4 -4l-10.5 10.5v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}
function IconHome() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M5 12l-2 0l9 -9l9 9l-2 0" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" />
      <path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6" />
    </svg>
  );
}
function IconSparkles() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z" />
      <path d="M16 6a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z" />
      <path d="M9 9a3 3 0 0 1 3 3a3 3 0 0 1 3 -3a3 3 0 0 1 -3 -3a3 3 0 0 1 -3 3z" />
    </svg>
  );
}
function IconRefresh() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" />
      <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />
    </svg>
  );
}

/** Иконка колонки-грани (в брендовом зелёном). Отметку «пройдено» можно ставить на
 *  любой работе любой грани (см. чекбокс в карточке). */
const FACE_META: Record<Face, { icon: ReactNode }> = {
  kr: { icon: <IconPencil /> },
  dz: { icon: <IconHome /> },
  new: { icon: <IconSparkles /> },
  repeat: { icon: <IconRefresh /> },
};

/**
 * Страница номера — «тёплая светлая тема со статусами»: кремовый борд, колонка «№»
 * и 4 колонки-грани (Классная работа · Домашнее задание · NEW · Повторение), в каждой
 * карточки-работы (КР1, ДЗ1…) с акцент-полосой цвета грани, прогресс-баром d/t и
 * плашкой-статусом (готово · в процессе · не начато). Клик по карточке открывает
 * разбор (видео + таймкоды + карусель). Кружок на КР/NEW — отметка «пройдено».
 * `initialFace`/`initialBlock` (диплинк из «Избранного») открывают работу сразу.
 * Данные (названия, прогресс) из buildTopicTable; прогресс — mock.
 */
export function NumberScreen({
  courseId,
  cardId,
  initialFace,
  initialBlock,
}: {
  courseId: string;
  cardId: string;
  initialFace?: Face;
  initialBlock?: string;
}) {
  const [open, setOpen] = useState<{ section: Face; id: string } | null>(
    initialFace && initialBlock ? { section: initialFace, id: initialBlock } : null,
  );
  const fav = useFavorites(courseId);
  const done = useWorksDone(courseId);

  const table = buildTopicTable(cardId);
  const content = numberContent(cardId);
  if (!table || !content) return null; // страница гейтит через notFound()

  const favApi: FavApi = { has: fav.has, toggle: fav.toggle };

  // Разбор работы.
  if (open) {
    const blocks = open.section === 'new' ? content.bundles : content[open.section];
    const block = blocks.find((b) => b.id === open.id);
    if (block) {
      const ctx: Ctx = {
        cardId,
        cardLabel: `№${table.numberDisplay}`,
        face: open.section,
        faceLabel: FACE_LABEL[open.section],
      };
      return (
        <div className={styles.detail}>
          <button type="button" className={styles.back} onClick={() => setOpen(null)}>
            ← Все работы
          </button>
          <BlockView ctx={ctx} block={block} favApi={favApi} />
        </div>
      );
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        {/* Номер вынесен наверх крупной цифрой; в таблице столбца «№» больше нет. */}
        <header className={styles.numHead}>
          <span className={styles.huge}>{table.numberDisplay}</span>
          <div className={styles.numMeta}>
            <span className={styles.numEye}>Номер</span>
            {table.title && <span className={styles.numTopic}>{table.title}</span>}
          </div>
        </header>
        <div className={styles.board}>
          {/* Шапка — ОДНА сплошная зелёная полоса (не 4 сегмента), поэтому между
              гранями в ней нет субпиксельных швов. */}
          <div className={styles.head}>
            {table.columns.map((c) => (
              <div key={c.key} className={styles.colHead}>
                <span className={styles.colIcon}>{FACE_META[c.key].icon}</span>
                <span className={styles.colTitle}>{c.heading}</span>
              </div>
            ))}
          </div>
          <div className={styles.grid}>
            {table.columns.map((c) => {
              return (
                <div key={c.key} className={styles.col}>
                  <div className={styles.cards}>
                    {c.works.length === 0 ? (
                      c.key === 'new' ? (
                        <div className={styles.newEmpty}>
                          <p className={styles.newEmptyText}>
                            За этот год новых типов задач в этом номере не появилось.
                          </p>
                        </div>
                      ) : (
                        <p className={styles.empty}>Пока нет работ</p>
                      )
                    ) : (
                      c.works.map((w) => {
                        // Любой блок можно отметить «пройдено» вручную. Отметка красит
                        // блок и полосу слева; всегда переключается.
                        const checked = done.has(w.id);
                        return (
                          <div
                            key={w.id}
                            className={`${styles.card} ${checked ? styles.cardDone : ''}`}
                          >
                            <span className={styles.bar} aria-hidden="true" />
                            <button
                              type="button"
                              className={styles.cardBody}
                              onClick={() => setOpen({ section: c.key, id: w.id })}
                            >
                              <span className={styles.cardTitle}>{w.name}</span>
                            </button>
                            <button
                              type="button"
                              className={`${styles.check} ${checked ? styles.checkOn : ''}`}
                              aria-pressed={checked}
                              aria-label={
                                checked
                                  ? `${w.badge}: снять отметку «пройдено»`
                                  : `${w.badge}: отметить «пройдено»`
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                done.toggle(w.id);
                              }}
                            >
                              <svg
                                className={styles.checkTick}
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                              >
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
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Внутренность работы: видео на весь блок + плашка таймкодов + карусель задач. */
function BlockView({ ctx, block, favApi }: { ctx: Ctx; block: Block; favApi: FavApi }) {
  const jump = block.timecodes[Math.min(1, block.timecodes.length - 1)]?.time ?? '00:00';
  return (
    <div>
      <div className={styles.blockHead}>
        <div className={styles.video} role="img" aria-label={`Видео разбора: ${block.title}`}>
          <span className={styles.videoPlay} aria-hidden="true" />
          <span className={styles.videoLabel}>Видео разбора · {block.title}</span>
        </div>
        <div className={styles.timecodes}>
          <div className={styles.tcHead}>Таймкоды</div>
          <ul className={styles.tcList}>
            {block.timecodes.map((tc) => (
              <li key={tc.time}>
                <button type="button" className={styles.tcItem}>
                  <span className={styles.tcTime}>{tc.time}</span>
                  <span className={styles.tcLabel}>{tc.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Carousel ctx={ctx} block={block} jump={jump} favApi={favApi} />
    </div>
  );
}

/** Карусель задач: на экране одна, переключаешься вперёд/назад, виден счётчик. */
function Carousel({
  ctx,
  block,
  jump,
  favApi,
}: {
  ctx: Ctx;
  block: Block;
  jump: string;
  favApi: FavApi;
}) {
  const [i, setI] = useState(0);
  const task = block.tasks[i];
  const fav: FavoriteTask = {
    id: task.id,
    cardId: ctx.cardId,
    cardLabel: ctx.cardLabel,
    face: ctx.face,
    faceLabel: ctx.faceLabel,
    blockId: block.id,
    blockTitle: block.title,
    taskLabel: task.label,
    kind: task.kind,
    answer: task.answer,
    jump,
  };
  return (
    <div className={styles.carousel}>
      <div className={styles.carHead}>
        <span className={styles.carPos}>
          Задача {i + 1} / {block.tasks.length}
        </span>
        <div className={styles.carNav}>
          <button
            type="button"
            className={styles.carBtn}
            disabled={i === 0}
            onClick={() => setI((v) => v - 1)}
            aria-label="Предыдущая задача"
          >
            ‹
          </button>
          <button
            type="button"
            className={styles.carBtn}
            disabled={i === block.tasks.length - 1}
            onClick={() => setI((v) => v + 1)}
            aria-label="Следующая задача"
          >
            ›
          </button>
        </div>
      </div>
      <TaskCard
        key={task.id}
        task={task}
        jump={jump}
        headerLabel={task.label}
        starred={favApi.has(task.id)}
        onToggleStar={() => favApi.toggle(fav)}
      />
    </div>
  );
}
