'use client';

import { useState } from 'react';

import { useFavorites, type FavoriteTask } from '@/lib/favorites';
import { buildTopicTable, numberContent, type Block, type Face } from '@/lib/numbers-data';

import { TaskCard } from './TaskCard';
import styles from './NumberScreen.module.css';

type Ctx = { cardId: string; cardLabel: string; face: Face; faceLabel: string };
type FavApi = { has: (id: string) => boolean; toggle: (fav: FavoriteTask) => void };

const FACE_LABEL: Record<Face, string> = { kr: 'КР', dz: 'ДЗ', new: 'NEW', repeat: 'Повторение' };

/**
 * Страница номера — таблица в стиле ШАД (референс автора): левая колонка «№» с
 * номером, дальше 4 колонки-грани (Классная работа · Домашнее задание · NEW ·
 * Повторение), в ячейках — работы номера строками (КР1, ДЗ1…). Клик по работе
 * открывает разбор (видео + таймкоды + карусель задач). `initialFace`/`initialBlock`
 * (диплинк из «Избранного») открывают работу сразу. Прогресс — mock.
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
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.thNum}>
                №
              </th>
              {table.columns.map((c) => (
                <th key={c.key} scope="col">
                  {c.heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.numCell}>{table.numberDisplay}</td>
              {table.columns.map((c) => (
                <td key={c.key} className={styles.cell}>
                  {c.works.length === 0 ? (
                    <p className={styles.empty}>Пока нет работ</p>
                  ) : (
                    <ul className={styles.works}>
                      {c.works.map((w) => (
                        <li key={w.id}>
                          <button
                            type="button"
                            className={styles.work}
                            onClick={() => setOpen({ section: c.key, id: w.id })}
                          >
                            <span className={styles.workBadge}>{w.badge}</span>
                            <span className={styles.workRight}>
                              <span className={styles.workMeta}>
                                {w.solved}/{w.total}
                              </span>
                              {w.status === 'done' && (
                                <svg
                                  className={styles.workDone}
                                  viewBox="0 0 16 16"
                                  aria-hidden="true"
                                >
                                  <path d="M3.5 8.5l3 3 6-6.5" />
                                </svg>
                              )}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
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
