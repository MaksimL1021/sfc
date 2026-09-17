'use client';

import { useState } from 'react';
import Link from 'next/link';

import { type FavoriteTaskInfo } from '@/lib/favorites';
import { getCard } from '@/lib/numbers-data';

/* Оформление карточки берём один в один у разбора работы (грань КР): бейдж задачи,
   звезда, условие, «Показать ответ» и ответ. Стили и рендер условия/ответа общие,
   из модуля разбора: одна задача должна выглядеть одинаково и в номере, и здесь,
   иначе две копии правил разъедутся при первой же правке. */
import q from '@/components/learn/numbers/NumberScreen.module.css';
import { StarIcon, TaskCondition, TaskActions } from '@/components/learn/numbers/TaskCondition';
import styles from './FavoriteTaskCard.module.css';

const FACE_LABEL: Record<FavoriteTaskInfo['face'], string> = {
  kr: 'Классная работа',
  dz: 'Домашнее задание',
  new: 'NEW',
  repeat: 'Повторение',
};

/** Путь до задачи: `№5 / Классная работа / КР1 / Задача 1`. */
function pathOf(info: FavoriteTaskInfo): string {
  const card = getCard(info.number);
  const parts = [
    card?.label ?? `№${info.number}`,
    FACE_LABEL[info.face],
    info.block.badge,
    `Задача ${info.index + 1}`,
  ];
  return parts.join(' / ');
}

/**
 * Карточка отмеченной задачи в «Избранном». От карточки в разборе номера отличается
 * одним: над бейджем стоит полный путь (из какого номера, грани и блока пришла
 * задача) вместо короткого бейджа, звезда всегда закрашена и снимает отметку.
 */
export function FavoriteTaskCard({
  info,
  href,
  onUnstar,
}: {
  info: FavoriteTaskInfo;
  /** Ссылка в исходный блок грани, откуда задача отмечена. */
  href: string;
  onUnstar: () => void;
}) {
  const [open, setOpen] = useState(false);
  const path = pathOf(info);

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
          <StarIcon />
        </button>
      </div>

      <div className={q.qRule} />
      <div className={q.qCond}>
        <TaskCondition task={info.task} index={info.index} />
      </div>
      <div className={q.qRule} />
      <TaskActions
        task={info.task}
        index={info.index}
        open={open}
        onToggle={() => setOpen((o) => !o)}
      />
    </article>
  );
}
