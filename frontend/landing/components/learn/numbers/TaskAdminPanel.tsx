'use client';

import { useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { isEditor, useAuth } from '@/lib/auth';
import {
  replaceTaskFile,
  updateTaskAnswer,
  type ContentTask,
  type FileSlot,
  type NumberTemplate,
} from '@/lib/content-api';

import styles from './TaskAdminPanel.module.css';

/**
 * Редакторская полоса под карточкой задачи: поправить ответ и заменить приложенный
 * файл с входными данными, не заходя на сервер со скриптами импорта.
 *
 * Видна только админу и помощникам (`isEditor`); у ученика её нет, а если бы и
 * была, сами эндпоинты отвечают 403. Панель намеренно тихая: тонкая пунктирная
 * рамка и текстовые кнопки, чтобы не спорить с самой задачей.
 *
 * После сохранения зовёт `onSaved`: экран номера перезапрашивает контент, потому
 * что ссылки на файлы подписанные и после замены должны выдаться заново.
 */
export function TaskAdminPanel({
  task,
  template,
  onSaved,
}: {
  task: ContentTask | undefined;
  /** Шаблон номера: файлы показываем только там, где они в номере бывают. */
  template: NumberTemplate | null;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const editor = isEditor(user);
  const [answer, setAnswer] = useState(task?.answer ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileA = useRef<HTMLInputElement>(null);
  const fileB = useRef<HTMLInputElement>(null);

  // Переключились на ДРУГУЮ задачу — поле показывает её ответ, а сообщения от
  // прошлой сбрасываются. На сам текст ответа не завязываемся намеренно: после
  // сохранения экран перезапрашивает номер, ответ приезжает новый, и «Ответ
  // сохранён» гасло бы в тот же кадр, не успев прочитаться.
  const taskId = task?.id;
  useEffect(() => {
    setAnswer(task?.answer ?? '');
    setError(null);
    setNotice(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- следим только за сменой задачи
  }, [taskId]);

  if (!editor || !task) return null;

  const token = () => {
    const t = getAccessToken();
    if (t === null) throw new ApiError(401, 'Сессия истекла. Войдите заново.');
    return t;
  };

  const report = (err: unknown, fallback: string) =>
    setError(err instanceof ApiError ? err.message : fallback);

  async function saveAnswer() {
    if (!task) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await updateTaskAnswer(task.id, answer.trim(), token());
      setNotice('Ответ сохранён');
      onSaved();
    } catch (err) {
      report(err, 'Не удалось сохранить ответ.');
    } finally {
      setBusy(false);
    }
  }

  async function upload(slot: FileSlot, input: HTMLInputElement | null) {
    const file = input?.files?.[0];
    if (!file || !task) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await replaceTaskFile(task.id, slot, file, token());
      setNotice(slot === 'b' ? 'Файл «Б» заменён' : 'Файл заменён');
      onSaved();
    } catch (err) {
      report(err, 'Не удалось загрузить файл.');
    } finally {
      setBusy(false);
      if (input) input.value = ''; // тот же файл можно выбрать повторно
    }
  }

  const answerChanged = answer.trim() !== (task.answer ?? '');
  const hasFileA = Boolean(task.file_url);
  // Файлы есть не в каждом номере. Кнопку показываем там, где номер их допускает
  // (или где файл у задачи уже есть — такой можно заменить всегда).
  const canFile = hasFileA || (template?.allows_file ?? false);
  const canFileB = Boolean(task.file_url_b) || (template?.allows_file_b ?? false);
  const accept = template?.file_suffixes.length
    ? template.file_suffixes.join(',')
    : '.txt,.csv,.xls,.xlsx,.ods';

  return (
    <div className={styles.panel}>
      <span className={styles.badge}>Редактор</span>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`ans-${task.subnumber}`}>
          Ответ
        </label>
        <input
          id={`ans-${task.subnumber}`}
          type="text"
          className={styles.input}
          value={answer}
          maxLength={4000}
          placeholder="ответ пока не добавлен"
          onChange={(e) => setAnswer(e.target.value)}
          disabled={busy}
        />
        <button
          type="button"
          className={styles.action}
          onClick={saveAnswer}
          disabled={busy || !answerChanged}
        >
          Сохранить
        </button>
      </div>

      {canFile && (
        <div className={styles.files}>
          <span className={styles.label}>{hasFileA ? 'Заменить файл' : 'Приложить файл'}</span>
          <label className={styles.action}>
            {hasFileA ? 'Файл А' : 'Выбрать'}
            <input
              ref={fileA}
              type="file"
              accept={accept}
              onChange={() => upload('a', fileA.current)}
              disabled={busy}
            />
          </label>
          {/* «Б» есть только там, где уже есть «А» и где номер такое допускает:
              это второй вариант входных данных, как у №27. */}
          {hasFileA && canFileB && (
            <label className={styles.action}>
              {task.file_url_b ? 'Файл Б' : 'Добавить Б'}
              <input
                ref={fileB}
                type="file"
                accept={accept}
                onChange={() => upload('b', fileB.current)}
                disabled={busy}
              />
            </label>
          )}
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}
      {notice && !error && <p className={styles.notice}>{notice}</p>}
    </div>
  );
}
