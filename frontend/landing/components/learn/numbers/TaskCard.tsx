'use client';

import { useState } from 'react';
import Link from 'next/link';

import type { Task } from '@/lib/numbers-data';

import styles from './TaskCard.module.css';

type Verdict = 'correct' | 'incorrect' | 'empty';

/**
 * Карточка задачи, общая для граней и «Избранного». КР-тип: решение с ответом в
 * конце, без ввода. ДЗ-тип: поле ввода + «Ответить» (Верно/Неверно/Введите ответ),
 * решение без ответа. Шапка: `headerLabel` (в грани «Задача 3», в Избранном полный
 * путь `№17 / КР1 / Задача 3`) слева, звёздочка справа вверху (Confluence «Грань КР»
 * + «Избранное»). Тело задачи — заглушка по спеке.
 */
export function TaskCard({
  task,
  jump,
  jumpHref,
  headerLabel,
  starred,
  onToggleStar,
}: {
  task: Task;
  jump: string;
  /** Если задан (в «Избранном»), таймкод это ссылка в исходный блок; иначе кнопка. */
  jumpHref?: string;
  headerLabel: string;
  starred: boolean;
  onToggleStar: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [verdict, setVerdict] = useState<Verdict | null>(null);

  const check = () => {
    const v = value.trim();
    setVerdict(!v ? 'empty' : v === task.answer ? 'correct' : 'incorrect');
  };

  return (
    <article className={styles.task}>
      <div className={styles.head}>
        <span className={styles.headLabel}>{headerLabel}</span>
        <button
          type="button"
          className={`${styles.star}${starred ? ` ${styles.starOn}` : ''}`}
          aria-pressed={starred}
          aria-label={starred ? 'Убрать из избранного' : 'Добавить в избранное'}
          onClick={onToggleStar}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9L3.42 9.63l5.93-.86z" />
          </svg>
        </button>
      </div>

      <div className={styles.body}>Тело задачи · заглушка</div>

      {task.kind === 'dz' && (
        <div className={styles.answer}>
          <div className={styles.answerRow}>
            <input
              className={styles.input}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setVerdict(null);
              }}
              placeholder="Твой ответ"
              aria-label="Твой ответ"
            />
            <button type="button" className="btn btn-lg" onClick={check}>
              Ответить
            </button>
          </div>
          {verdict && (
            <p className={`${styles.verdict} ${styles[verdict]}`} role="status">
              {verdict === 'correct'
                ? 'Верно'
                : verdict === 'incorrect'
                  ? 'Неверно'
                  : 'Введите ответ'}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        className={styles.solToggle}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Скрыть решение' : 'Показать решение'}
      </button>

      {open && (
        <div className={styles.solution}>
          {jumpHref ? (
            <Link href={jumpHref} className={styles.tc}>
              → смотреть в видео с {jump}
            </Link>
          ) : (
            <button type="button" className={styles.tc}>
              → смотреть в видео с {jump}
            </button>
          )}
          <p className={styles.solText}>
            Здесь будет разбор этой задачи. Подробное тело и решение появятся позже, пока спека
            держит их заглушкой.
          </p>
          {task.kind === 'kr' && (
            <p className={styles.ansLine}>
              <span className={styles.ansCap}>Ответ:</span> {task.answer}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
