'use client';

import { useEffect, useState } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { getTasksWithoutAnswer, updateTaskAnswer, type ContentTask } from '@/lib/content-api';

import { TaskCondition } from './TaskCondition';
import numberStyles from './NumberScreen.module.css';
import styles from './AnswerGaps.module.css';

/**
 * «Дыры»: задачи без ответа, одна за другой. Ответов не хватает у 100+ задач
 * (№25 и №27 целиком: там ответ табличный и в имени файла выгрузки не кодируется),
 * и закрывать их по одной через карточку задачи — это сотня переходов. Здесь
 * условие и поле ответа стоят рядом, а «Сохранить и дальше» сразу ведёт к
 * следующей дыре.
 *
 * Экран редакторский: список приходит с `/content/tasks/without-answer`, который
 * открыт только админу и помощникам.
 */
export function AnswerGaps({ onBack }: { onBack: () => void }) {
  const [queue, setQueue] = useState<ContentTask[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState(0);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    let active = true;
    getTasksWithoutAnswer(token)
      .then((tasks) => {
        if (active) setQueue(tasks);
      })
      .catch(() => {
        if (active) setQueue([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const task = queue?.[index];

  // Перешли к другой задаче — поле пустое, прошлые сообщения ни при чём.
  useEffect(() => {
    setAnswer('');
    setError(null);
  }, [task?.id]);

  async function save() {
    if (!task || answer.trim() === '') return;
    const token = getAccessToken();
    if (token === null) {
      setError('Сессия истекла. Войдите заново.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateTaskAnswer(task.id, answer.trim(), token);
      setClosed((n) => n + 1);
      setIndex((i) => i + 1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить ответ.');
    } finally {
      setBusy(false);
    }
  }

  const total = queue?.length ?? 0;
  const done = queue !== null && index >= total;

  return (
    <div className={`container ${styles.screen}`}>
      <div className={styles.head}>
        <button type="button" className={numberStyles.back} onClick={onBack}>
          ← К номерам
        </button>
        <h2 className={styles.title}>Задачи без ответа</h2>
        {queue !== null && !done && (
          <span className={styles.counter}>
            {index + 1} из {total}
          </span>
        )}
      </div>

      {queue === null && <p className={numberStyles.empty}>Загрузка…</p>}

      {done && (
        <p className={styles.finished}>
          {total === 0
            ? 'Дыр нет: у всех задач есть ответ.'
            : `Готово. Закрыто за этот заход: ${closed} из ${total}.`}
        </p>
      )}

      {task && (
        <>
          <div className={styles.where}>
            №{task.number} · {task.gran_slug} · задача {task.subnumber}
          </div>

          <article className={styles.card}>
            <div className={numberStyles.qCond}>
              <TaskCondition task={task} index={task.subnumber - 1} />
            </div>
          </article>

          <div className={styles.answerRow}>
            <label className={styles.label} htmlFor="gap-answer">
              Ответ
            </label>
            {/* Ответ бывает многострочным (табличные №25 и №27), поэтому поле
                растягивается, а не однострочное. */}
            <textarea
              id="gap-answer"
              className={styles.input}
              value={answer}
              rows={3}
              maxLength={4000}
              placeholder="как в документе с ответами; несколько строк — так и вводи"
              onChange={(e) => setAnswer(e.target.value)}
              disabled={busy}
            />
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.actions}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={save}
              disabled={busy || answer.trim() === ''}
            >
              {busy ? 'Сохраняем…' : 'Сохранить и дальше'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setIndex((i) => i + 1)}
              disabled={busy}
            >
              Пропустить
            </button>
            <span className={styles.note}>закрыто за заход: {closed}</span>
          </div>
        </>
      )}
    </div>
  );
}
