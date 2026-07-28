'use client';

import Link from 'next/link';
import { useState } from 'react';

import type { InfoBlock } from '@/lib/info-blocks';
import { usePlanDone } from '@/lib/plan-done';

import { WorkMedia } from '../numbers/WorkMedia';
import numberStyles from '../numbers/NumberScreen.module.css';
import { InfoCover } from './InfoCover';
import styles from './InfoScreen.module.css';

/**
 * Страница информационного блока маршрута (приветствие, установка ПО, прощание).
 * Устроена как разбор работы, но короче: возврат в «План», плеер с обложкой,
 * панель таймкодов и отметка «пройдено». Карточки задачи и степпера тут нет:
 * блок не про задачи, а про одно видео.
 *
 * Блок «плеер + таймкоды + отметка» — общий с разбором работы (`WorkMedia`),
 * поэтому и классы берём из `NumberScreen.module.css`: макет обеих страниц
 * должен совпадать буквально.
 *
 * Отметка живёт в множестве маршрута (`usePlanDone`, ключ `sfc:plan:<курс>:done`),
 * то есть галочка здесь и галочка на карточке блока в «Плане» — одна и та же.
 */
export function InfoScreen({ courseId, block }: { courseId: string; block: InfoBlock }) {
  // Позиция плеера: клик по таймкоду перематывает видео (настоящий плеер получит `at`).
  const [at, setAt] = useState(0);
  const { done, toggle } = usePlanDone(courseId);

  return (
    <div className={styles.page}>
      <div className={`container ${numberStyles.detail}`}>
        {/* Возврат называет место назначения, как «← К номеру» в разборе работы. */}
        <Link href={`/learn/${courseId}`} className={numberStyles.back}>
          ← К плану
        </Link>
        {/* Заголовок нарисован на обложке, поэтому в потоке он только для скринридеров. */}
        <h1 className="sr-only">{block.title}</h1>
        <WorkMedia
          cover={<InfoCover block={block} />}
          videoLabel={`Видео: ${block.title}, позиция ${block.timecodes[at].tc}`}
          timecodes={block.timecodes}
          at={at}
          onSeek={setAt}
          doneLabel={block.doneLabel}
          isDone={done.has(block.id)}
          onToggleDone={() => toggle(block.id)}
        />
      </div>
    </div>
  );
}
