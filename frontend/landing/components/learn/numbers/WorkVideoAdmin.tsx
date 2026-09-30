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
 * Файл разбора заливается к нам в хранилище, а не берётся ссылкой на чужой
 * плеер, поэтому у кнопки есть проценты: разбор весит сотни мегабайт и едет
 * минутами.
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
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [timecodes, setTimecodes] = useState(toText(video));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Перешли на ДРУГУЮ работу — поля показывают её разбор. На сам объект разбора
  // не завязываемся: после сохранения экран перезапрашивает видео, объект
  // приезжает новый, и сообщение «Разбор загружен» гасло бы в тот же кадр, не
  // успев прочитаться. Таймкоды при этом всё равно верные: их только что
  // отправили из этой же формы.
  useEffect(() => {
    setFile(null);
    setProgress(null);
    setTimecodes(toText(video));
    setError(null);
    setNotice(null);
    setOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- следим за сменой работы
  }, [block]);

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
        { number, gran_slug: block, timecodes: parse(timecodes), file },
        token(),
        setProgress,
      );
      setFile(null);
      setNotice(file ? 'Разбор загружен' : 'Таймкоды сохранены');
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить разбор.');
    } finally {
      setBusy(false);
      setProgress(null);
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
        <span className={styles.label}>Файл</span>
        <label className={styles.action}>
          {file ? file.name : video ? 'Заменить файл разбора' : 'Выбрать файл разбора'}
          <input
            type="file"
            accept=".mp4,.webm,.mov,.m4v"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={busy}
          />
        </label>
        {file && <span className={styles.label}>{(file.size / 1024 / 1024).toFixed(0)} МБ</span>}
        {video && !file && <span className={styles.label}>разбор уже загружен</span>}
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
        disabled={busy || (!file && !video)}
      >
        {progress !== null && progress < 100 ? `Загрузка ${progress}%` : 'Сохранить'}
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
