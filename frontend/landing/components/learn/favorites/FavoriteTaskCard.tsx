'use client';

import { useState } from 'react';
import Link from 'next/link';

import { CodeBlock } from '@/components/learn/numbers/CodeBlock';
import { RAZBOR_TASKS, TaskCondition } from '@/components/learn/numbers/razborContent';
import { WORK_TITLE, workNameOf } from '@/lib/numbers-data';
import type { FavoriteTask } from '@/lib/favorites';

/* Оформление карточки берём один в один у разбора работы (грань КР): бейдж задачи,
   звезда, условие, «Показать ответ» и блок Таймкод · Решение · Ответ. Стили общие,
   из модуля разбора: одна задача должна выглядеть одинаково и в работе, и здесь,
   иначе две копии правил разъедутся при первой же правке. */
import q from '@/components/learn/numbers/NumberScreen.module.css';
import styles from './FavoriteTaskCard.module.css';

/** ЗАГЛУШКА: тела задач ещё нет в данных, поэтому условие, решение и ответ берём
 *  у первой задачи разбора КР. Когда бэк начнёт отдавать задачу по id, эта
 *  константа уходит, а на её место встаёт содержимое самой отмеченной задачи. */
const STUB = RAZBOR_TASKS[0];

/**
 * Путь до задачи: `№5 / Классная работа / Тема работы / Задача 1`. Работа зовётся так
 * же, как на странице номера, то есть своей темой; `blockTitle` из отметки для этого
 * не годится (там лежит порядковый бейдж «КР1») и остаётся запасным вариантом.
 * Сегмент с названием пропускаем, когда темы у номера нет: тогда работа и есть
 * «Классная работа», и слово повторилось бы дважды подряд.
 */
function pathOf(it: FavoriteTask): string {
  const face = WORK_TITLE[it.face];
  const name = workNameOf(it.cardId, it.face, it.blockId) ?? it.blockTitle;
  const parts = [it.cardLabel, face];
  if (name && name !== face) parts.push(name);
  parts.push(it.taskLabel);
  return parts.join(' / ');
}

/**
 * Карточка отмеченной задачи в «Избранном». От карточки в разборе работы отличается
 * двумя вещами: над бейджем стоит полный путь (из какого номера, грани и работы
 * пришла задача), а таймкод не перематывает плеер, а уводит ссылкой в исходный блок,
 * плеера здесь нет.
 */
export function FavoriteTaskCard({
  item,
  href,
  onUnstar,
}: {
  item: FavoriteTask;
  /** Ссылка в исходный блок грани, откуда задача отмечена. */
  href: string;
  onUnstar: () => void;
}) {
  const [open, setOpen] = useState(false);
  const path = pathOf(item);

  return (
    <article className={`${q.qCard}${open ? ` ${q.qCardOpen}` : ''}`}>
      <div className={styles.top}>
        <Link href={href} className={styles.path}>
          {path}
        </Link>
        <button
          type="button"
          className={`${q.favStar} ${q.favStarOn}`}
          aria-pressed="true"
          aria-label={`Убрать ${path} из избранного`}
          onClick={onUnstar}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9L3.42 9.63l5.93-.86z" />
          </svg>
        </button>
      </div>

      <div className={q.qRule} />
      <div className={q.qCond}>
        <TaskCondition index={0} />
      </div>
      <div className={q.qRule} />

      <div className={q.qActions}>
        <button
          type="button"
          className={`${q.revealBtn}${open ? ` ${q.revealOpen}` : ''}`}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Скрыть ответ' : 'Показать ответ'}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>

      {open && (
        <div className={q.answer}>
          <div className={`${q.ansRow} ${q.ansRowTc}`}>
            <span className={q.ansLabel}>Разбор</span>
            <div className={q.tcList}>
              {/* Плеера в «Избранном» нет: своего времени эта строка не показывает, а
                  просто уводит ссылкой в исходный блок грани, где задача разбирается
                  на видео. Отсюда и значок цепи, обычный знак ссылки. */}
              <Link
                href={href}
                className={styles.videoLink}
                aria-label="Открыть видео разбора"
                title="Открыть видео разбора"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 15l6 -6" />
                  <path d="M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464" />
                  <path d="M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463" />
                </svg>
              </Link>
            </div>
          </div>
          <div className={`${q.ansRow} ${q.ansRowCode}`}>
            <span className={q.ansLabel}>Решение</span>
            <CodeBlock code={STUB.code} />
          </div>
          <div className={`${q.ansRow} ${q.ansRowAnswer}`}>
            <span className={q.ansLabel}>Ответ</span>
            <span className={q.ansValue}>{STUB.answer}</span>
          </div>
        </div>
      )}
    </article>
  );
}
