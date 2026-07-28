'use client';

import type { ReactNode } from 'react';

import styles from './NumberScreen.module.css';

/**
 * Верх страницы разбора: плеер с обложкой слева, панель «Таймкоды» справа и под
 * ней ручная отметка «пройдено». Вынесен из `NumberScreen` без изменений (те же
 * классы `NumberScreen.module.css`), чтобы ровно тот же блок стоял на странице
 * информационного блока маршрута (`InfoScreen`): один макет, одно место правки.
 *
 * Позиция плеера (`at`) живёт снаружи: у разбора работы клик по таймкоду
 * перематывает видео, но карточку задачи под ним не трогает.
 */
export function WorkMedia({
  cover,
  videoLabel,
  timecodes,
  at,
  onSeek,
  doneLabel,
  isDone,
  onToggleDone,
}: {
  /** Подложка плеера: обложка работы или информационного блока. */
  cover: ReactNode;
  videoLabel: string;
  timecodes: { tc: string; label: string }[];
  at: number;
  onSeek: (index: number) => void;
  /** Подпись отметки: утверждение, которое подтверждают галочкой (не приказ). */
  doneLabel: string;
  isDone: boolean;
  onToggleDone: () => void;
}) {
  return (
    <div className={styles.headRow}>
      <div className={styles.video} role="img" aria-label={videoLabel}>
        {/* Обложка занимает плеер целиком; кнопки и таймкода поверх нет, позицию
            показывает панель «Таймкоды» справа. Настоящий плеер получит `at`. */}
        {cover}
      </div>
      <div className={styles.sideCol}>
        <div className={styles.tcPanel}>
          <div className={styles.tcPanelInner}>
            <div className={styles.tcPanelHead}>Таймкоды</div>
            <div className={styles.tcScroll}>
              <ul className={styles.tcAll}>
                {timecodes.map((t, k) => (
                  <li key={k}>
                    <button
                      type="button"
                      className={`${styles.tcAllItem}${k === at ? ` ${styles.tcAllOn}` : ''}`}
                      aria-label={`Перемотать на ${t.tc}, ${t.label}`}
                      aria-current={k === at ? 'true' : undefined}
                      onClick={() => onSeek(k)}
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
            </div>
          </div>
        </div>
        {/* Ручная отметка «пройдено» под панелью таймкодов. Подпись это утверждение,
            которое подтверждают галочкой, и от состояния она не меняется: отмечено
            или нет, видно по самой галочке и заливке блока. */}
        <label className={`${styles.doneRow}${isDone ? ` ${styles.doneRowOn}` : ''}`}>
          <input type="checkbox" checked={isDone} onChange={onToggleDone} aria-label={doneLabel} />
          <span className={styles.doneText}>{doneLabel}</span>
          <span className={styles.doneBox} aria-hidden="true">
            <svg className={styles.checkTick} viewBox="0 0 24 24" fill="none">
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
      </div>
    </div>
  );
}
