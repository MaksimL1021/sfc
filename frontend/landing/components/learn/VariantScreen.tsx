'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useSolvedVariants } from '@/lib/use-solved-variants';
import { variantPage, type VariantPage } from '@/lib/variants-data';

import { KompegeBar } from './KompegeBar';
import { VariantCover } from './VariantCover';
import numberStyles from './numbers/NumberScreen.module.css';
import { WorkMedia } from './numbers/WorkMedia';
import styles from './VariantScreen.module.css';

/** Подпись отметки: утверждение, которое ученик подтверждает галочкой. */
const DONE_LABEL = 'Вариант пройден';

/**
 * Страница варианта — устроена ровно как разбор классной работы: возврат, плеер
 * с обложкой, панель таймкодов и отметка. Блок «плеер + таймкоды + отметка» тот
 * же самый компонент (`WorkMedia`) и те же классы `NumberScreen.module.css`:
 * макет всех разборов курса должен совпадать буквально, правка одна на всех.
 *
 * Разбор снят не для всех вариантов: там, где его нет, на месте плеера стоит
 * пунктирная рамка (тот же приём, что у пустой грани «NEW» в таблице номера), а
 * панель таймкодов остаётся пустой. Раскладка при этом не меняется.
 *
 * Сам вариант ученик решает на источнике, поэтому здесь нет ни таймера, ни
 * ввода ответов, ни автопроверки.
 *
 * Отметка живёт в том же множестве, что и галочка «решено» на плитке в списке
 * (`useSolvedVariants`, ключ `sfc:var:<курс>:solved`), то есть это одна и та же
 * отметка с двух сторон.
 *
 * Спека: Confluence «Под ключ · Раздел „Варианты"» → «Страница варианта».
 * Ничего не рендерит для неизвестного id; маршрут гейтит через notFound().
 */
export function VariantScreen({ courseId, variantId }: { courseId: string; variantId: string }) {
  const { solved, toggle } = useSolvedVariants(courseId);

  const v = variantPage(variantId);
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

        {v.kind === 'razbor' ? (
          <Razbor variant={v} isDone={solved.has(v.id)} onToggleDone={() => toggle(v.id)} />
        ) : (
          <NoRazbor isDone={solved.has(v.id)} onToggleDone={() => toggle(v.id)} />
        )}

        {/* Сам вариант решается на источнике: одна длинная плашка под видео. */}
        <KompegeBar href={v.sourceUrl} text={v.sourceLabel} />
      </div>
    </div>
  );
}

/** Вариант с нашим разбором: плеер, таймкоды и отметка. */
function Razbor({
  variant,
  isDone,
  onToggleDone,
}: {
  variant: Extract<VariantPage, { kind: 'razbor' }>;
  isDone: boolean;
  onToggleDone: () => void;
}) {
  // Позиция плеера: клик по таймкоду перематывает видео (настоящий плеер получит `at`).
  const [at, setAt] = useState(0);
  return (
    <WorkMedia
      cover={<VariantCover name={variant.name} lead="Разбор варианта" />}
      videoLabel={`Видео разбора: ${variant.name}, позиция ${variant.timecodes[at].time}`}
      timecodes={variant.timecodes.map((t) => ({ tc: t.time, label: t.label }))}
      at={at}
      onSeek={setAt}
      doneLabel={DONE_LABEL}
      isDone={isDone}
      onToggleDone={onToggleDone}
    />
  );
}

/**
 * Вариант без нашего разбора: страница та же до пикселя (плеер слева, панель
 * «Таймкоды» справа, отметка под ней), но плеер обведён пунктиром и говорит, что
 * разбора нет, а панель таймкодов стоит пустой. Пунктир тот же, что у пустой
 * грани «NEW» в таблице номера: пустое место в курсе выглядит одинаково.
 */
function NoRazbor({ isDone, onToggleDone }: { isDone: boolean; onToggleDone: () => void }) {
  return (
    <WorkMedia
      blank={{ videoNote: 'Видео-разбора этого варианта нет' }}
      doneLabel={DONE_LABEL}
      isDone={isDone}
      onToggleDone={onToggleDone}
    />
  );
}
