'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useSolvedVariants } from '@/lib/use-solved-variants';
import { realVariant } from '@/lib/variants-data';

import { KompegeBar } from './KompegeBar';
import { VariantCover } from './VariantCover';
import numberStyles from './numbers/NumberScreen.module.css';
import { WorkMedia } from './numbers/WorkMedia';
import styles from './VariantScreen.module.css';

/**
 * Страница варианта — устроена ровно как разбор классной работы: возврат, плеер
 * с обложкой, панель таймкодов и отметка. Блок «плеер + таймкоды + отметка» тот
 * же самый компонент (`WorkMedia`) и те же классы `NumberScreen.module.css`:
 * макет всех разборов курса должен совпадать буквально, правка одна на всех.
 *
 * Провал внутрь есть только у официальных вариантов (у них наше видео); Яндекс
 * и авторские уводят наружу сразу с плитки. Сам вариант ученик решает на
 * источнике, поэтому здесь нет ни таймера, ни ввода ответов, ни автопроверки.
 *
 * Отметка живёт в том же множестве, что и галочка «решено» на плитке в списке
 * (`useSolvedVariants`, ключ `sfc:var:<курс>:solved`), то есть это одна и та же
 * отметка с двух сторон.
 *
 * Спека: Confluence «Под ключ · Раздел „Варианты"» → «Страница варианта».
 * Ничего не рендерит для неизвестного id; маршрут гейтит через notFound().
 */
export function VariantScreen({ courseId, variantId }: { courseId: string; variantId: string }) {
  // Позиция плеера: клик по таймкоду перематывает видео (настоящий плеер получит `at`).
  const [at, setAt] = useState(0);
  const { solved, toggle } = useSolvedVariants(courseId);

  const v = realVariant(variantId);
  if (!v) return null;

  return (
    <div className={styles.page}>
      <div className={`container ${numberStyles.detail} ${styles.fit}`}>
        {/* Возврат называет место назначения, как «← К номеру» в разборе работы. */}
        <Link href={`/learn/${courseId}/variants`} className={numberStyles.back}>
          ← К вариантам
        </Link>
        {/* Название варианта нарисовано на обложке, поэтому в потоке оно только
            для скринридеров. */}
        <h1 className="sr-only">{v.name}</h1>
        <WorkMedia
          cover={<VariantCover name={v.name} lead="Разбор варианта" />}
          videoLabel={`Видео разбора: ${v.name}, позиция ${v.timecodes[at].time}`}
          timecodes={v.timecodes.map((t) => ({ tc: t.time, label: t.label }))}
          at={at}
          onSeek={setAt}
          doneLabel="Вариант пройден"
          isDone={solved.has(v.id)}
          onToggleDone={() => toggle(v.id)}
        />

        {/* Сам вариант решается на kompege: одна длинная плашка под видео. */}
        <KompegeBar />
      </div>
    </div>
  );
}
