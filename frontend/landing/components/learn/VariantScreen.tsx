'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useSolvedVariants } from '@/lib/use-solved-variants';
import { sourceLabel, useVariants } from '@/lib/variants';
import type { VariantRow } from '@/lib/variants-api';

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
 *
 * Витрина приезжает из сервиса `content` (её правит админка), поэтому вариант
 * ищем в общем контексте, а не в статике: пока список не пришёл, показываем
 * загрузку, а на неизвестный id говорим об этом словами. Раньше неизвестный id
 * отбивал серверный `notFound()`, но серверу теперь неоткуда знать список: он
 * платный и требует токен ученика.
 */
export function VariantScreen({ courseId, variantId }: { courseId: string; variantId: string }) {
  const { solved, toggle } = useSolvedVariants(courseId);
  const { items, ready } = useVariants();

  const v = items.find((x) => x.id === variantId);
  if (!v) {
    return (
      <div className={`container ${numberStyles.detail}`} aria-busy={!ready}>
        <Link href={`/learn/${courseId}/variants`} className={numberStyles.back}>
          ← К вариантам
        </Link>
        <p className={numberStyles.empty}>{ready ? 'Такого варианта нет' : 'Загрузка…'}</p>
      </div>
    );
  }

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

        {v.timecodes.length > 0 ? (
          <Razbor variant={v} isDone={solved.has(v.id)} onToggleDone={() => toggle(v.id)} />
        ) : (
          <NoRazbor isDone={solved.has(v.id)} onToggleDone={() => toggle(v.id)} />
        )}

        {/* Сам вариант решается на источнике: одна длинная плашка под видео. */}
        <KompegeBar href={v.source_url} text={sourceLabel(v.source_url)} />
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
  variant: VariantRow;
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
