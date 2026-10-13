'use client';

import type { ReactNode } from 'react';

import { WorkDone } from './WorkDone';
import styles from './NumberScreen.module.css';

type Common = {
  /** Подпись отметки: утверждение, которое подтверждают галочкой (не приказ). */
  doneLabel: string;
  isDone: boolean;
  onToggleDone: () => void;
};

type WithVideo = Common & {
  /** Подложка плеера: обложка работы или информационного блока. */
  cover: ReactNode;
  /** Внутри настоящий плеер: габарит колонки тот же, что у пустой рамки, но свою
   *  обводку и фон колонка снимает, их рисует плеер, заполняя её целиком. */
  coverFits?: boolean;
  videoLabel: string;
  timecodes: { tc: string; label: string }[];
  at: number;
  onSeek: (index: number) => void;
  blank?: never;
};

type Blank = Common & {
  /** Разбора нет: плеер заменяется пунктирной рамкой с короткой фразой, а панель
   *  таймкодов остаётся на месте пустой. Раскладка при этом не меняется. */
  blank: { videoNote: ReactNode };
};

/**
 * Верх страницы разбора: плеер с обложкой слева, панель «Таймкоды» справа и под
 * ней ручная отметка «пройдено». Вынесен из `NumberScreen` без изменений (те же
 * классы `NumberScreen.module.css`), чтобы ровно тот же блок стоял на странице
 * информационного блока маршрута (`InfoScreen`): один макет, одно место правки.
 *
 * Второй режим (`blank`) для материалов без нашего разбора: раскладка та же до
 * пикселя, но вместо плеера пунктирная рамка с короткой фразой, а панель
 * таймкодов стоит пустой. Так страница не «переезжает» из-за отсутствия видео.
 *
 * Позиция плеера (`at`) живёт снаружи: у разбора работы клик по таймкоду
 * перематывает видео, но карточку задачи под ним не трогает. Подсветку строки
 * двигает и само воспроизведение — см. `useRazborPosition` рядом с плеером.
 */
export function WorkMedia(props: WithVideo | Blank) {
  const { doneLabel, isDone, onToggleDone } = props;
  const blank = props.blank;

  return (
    <div className={styles.headRow}>
      <div
        className={`${styles.video}${blank ? ` ${styles.videoBlank}` : ''}${
          !blank && props.coverFits ? ` ${styles.videoFits}` : ''
        }`}
        // У пустой рамки внутри живой текст, поэтому она не картинка: иначе
        // скринридер прочитал бы подпись вместо самой фразы.
        role={blank ? undefined : 'img'}
        aria-label={blank ? undefined : props.videoLabel}
      >
        {/* Обложка занимает плеер целиком; кнопки и таймкода поверх нет, позицию
            показывает панель «Таймкоды» справа. Настоящий плеер получит `at`. */}
        {blank ? <div className={styles.videoBlankText}>{blank.videoNote}</div> : props.cover}
      </div>
      <div className={styles.sideCol}>
        <div className={styles.tcPanel}>
          <div className={styles.tcPanelInner}>
            <div className={styles.tcPanelHead}>Таймкоды</div>
            <div className={styles.tcScroll}>
              {/* Без разбора список пустой: панель остаётся на месте, но текста
                  в ней нет. */}
              {blank ? null : (
                <ul className={styles.tcAll}>
                  {props.timecodes.map((t, k) => (
                    <li key={k}>
                      <button
                        type="button"
                        className={`${styles.tcAllItem}${
                          k === props.at ? ` ${styles.tcAllOn}` : ''
                        }`}
                        aria-label={`Перемотать на ${t.tc}, ${t.label}`}
                        aria-current={k === props.at ? 'true' : undefined}
                        onClick={() => props.onSeek(k)}
                      >
                        {/* Рельса-акцент активной строки: заливку даём ей, а не всей кнопке. */}
                        <span className={styles.tcAllRail} aria-hidden="true" />
                        <span className={styles.tcAllStack}>
                          <span className={styles.tcAllTime}>{t.tc}</span>
                          <span className={styles.tcAllNum}>{t.label}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
        {/* Ручная отметка «пройдено» под панелью таймкодов. Разметка общая с
            страницами без плеера, поэтому живёт в `WorkDone`. */}
        <WorkDone label={doneLabel} isDone={isDone} onToggle={onToggleDone} />
      </div>
    </div>
  );
}
