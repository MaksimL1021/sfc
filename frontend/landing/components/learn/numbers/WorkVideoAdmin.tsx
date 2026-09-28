'use client';

import { useEffect, useState } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { isAdmin, isEditor, useAuth } from '@/lib/auth';
import { deleteWorkVideo, saveWorkVideo, type WorkVideo } from '@/lib/content-api';

import styles from './TaskAdminPanel.module.css';

/** Таймкоды текстом: «02:40 Задача 3» на строку — их переносят из описания видео,
 *  а не набирают по одному. Формат тот же, что у вариантов. */
function toText(video: WorkVideo | null): string {
  return (video?.timecodes ?? []).map((t) => `${t.time} ${t.label}`).join('\n');
}

function parse(text: string): { time: string; label: string }[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(' ');
      return at === -1
        ? { time: line, label: 'Разбор' }
        : { time: line.slice(0, at), label: line.slice(at + 1).trim() };
    });
}

/**
 * Редакторская полоса разбора работы: ссылка на видео и таймкоды.
 *
 * Стоит под самим плеером, чтобы правка была видна там же, где результат. Видна
 * только редактору; удалять разбор может админ, как и везде в админке.
 *
 * Подсказка про число задач не случайна: таймкоды обычно размечают по задачам
 * работы, и знать, сколько их, полезно прямо при наборе.
 */
export function WorkVideoAdmin({
  number,
  block,
  video,
  taskCount,
  onSaved,
}: {
  number: string;
  block: string;
  video: WorkVideo | null;
  taskCount: number;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const editor = isEditor(user);
  const canDelete = isAdmin(user);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(video?.url ?? '');
  const [timecodes, setTimecodes] = useState(toText(video));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Перешли на другую работу — поля показывают её разбор.
  useEffect(() => {
    setUrl(video?.url ?? '');
    setTimecodes(toText(video));
    setError(null);
    setNotice(null);
    setOpen(false);
  }, [video, block]);

  if (!editor) return null;

  const token = () => {
    const t = getAccessToken();
    if (t === null) throw new ApiError(401, 'Сессия истекла. Войдите заново.');
    return t;
  };

  async function save() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await saveWorkVideo(
        { number, gran_slug: block, url: url.trim(), timecodes: parse(timecodes) },
        token(),
      );
      setNotice('Разбор сохранён');
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить разбор.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await deleteWorkVideo(number, block, token());
      setNotice('Разбор убран');
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось убрать разбор.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className={styles.panel}>
        <span className={styles.badge}>Редактор</span>
        <button type="button" className={styles.action} onClick={() => setOpen(true)}>
          {video ? 'Изменить разбор' : 'Добавить разбор'}
        </button>
        {notice && <p className={styles.notice}>{notice}</p>}
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <span className={styles.badge}>Разбор</span>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`video-url-${block}`}>
          Ссылка
        </label>
        <input
          id={`video-url-${block}`}
          type="url"
          className={styles.input}
          value={url}
          maxLength={500}
          placeholder="https://youtu.be/… , rutube.ru/video/… , kinescope.io/…"
          onChange={(e) => setUrl(e.target.value)}
          disabled={busy}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`video-tc-${block}`}>
          Таймкоды
        </label>
        <textarea
          id={`video-tc-${block}`}
          className={styles.input}
          value={timecodes}
          rows={4}
          placeholder={`00:00 Вступление\n02:40 Задача 1`}
          onChange={(e) => setTimecodes(e.target.value)}
          disabled={busy}
        />
      </div>

      <span className={styles.label}>в работе задач: {taskCount}</span>

      <button
        type="button"
        className={styles.action}
        onClick={save}
        disabled={busy || url.trim() === ''}
      >
        Сохранить
      </button>
      {video && canDelete && (
        <button type="button" className={styles.action} onClick={remove} disabled={busy}>
          Убрать разбор
        </button>
      )}
      <button
        type="button"
        className={styles.action}
        onClick={() => setOpen(false)}
        disabled={busy}
      >
        Свернуть
      </button>

      {error && <p className={styles.error}>{error}</p>}
      {notice && !error && <p className={styles.notice}>{notice}</p>}
    </div>
  );
}
