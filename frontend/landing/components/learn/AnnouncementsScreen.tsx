'use client';

import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { formatAnnouncementDate } from '@/lib/announcements-data';
import { useAnnouncements } from '@/lib/announcements';
import { isAdmin, isEditor, useAuth } from '@/lib/auth';
import { useAnnouncementsRead } from '@/lib/use-announcements';
import type { Announcement, AnnouncementDraft } from '@/lib/announcements-api';

import styles from './AnnouncementsScreen.module.css';

/**
 * Course-interior «Объявления» — a one-way broadcast feed. Spec: Confluence
 * «Под ключ · Раздел „Объявления"». No local second row (single screen). The
 * feed is reverse-chronological; each card carries an unread green dot (top
 * right) until the student ticks it read manually. Read-state is shared with the
 * course header via useAnnouncementsRead, so the header dot goes dark once the
 * last card is ticked. Screen title and the static intro plate are dropped by
 * author's request: the feed starts right under the course header.
 *
 * Здесь же и редакторская часть: админ и помощники (`isEditor`) пишут объявления
 * прямо в ленте — форма это та же карточка, что и опубликованное объявление,
 * чтобы видеть результат на месте. Ученик редакторских кнопок не видит, а если
 * увидит (подменив роль в браузере), запись всё равно отобьёт бэкенд.
 */
export function AnnouncementsScreen() {
  const { user } = useAuth();
  const editor = isEditor(user);
  // Удаление — только у админа: помощник пишет и правит (см. `require_admin`
  // в сервисе content). Кнопку, которую всё равно отобьёт бэкенд, не рисуем.
  const canDelete = isAdmin(user);
  const { items, ready: feedReady, create, update, remove } = useAnnouncements();
  const { read, ready, toggle } = useAnnouncementsRead();
  const [composing, setComposing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.feed} aria-busy={!ready}>
          {editor &&
            (composing ? (
              <AnnouncementForm
                submitLabel="Опубликовать"
                onSubmit={async (draft) => {
                  await create(draft);
                  setComposing(false);
                }}
                onCancel={() => setComposing(false)}
              />
            ) : (
              <button type="button" className={styles.newCard} onClick={() => setComposing(true)}>
                <span className={styles.newPlus} aria-hidden="true">
                  +
                </span>
                Новое объявление
              </button>
            ))}

          {items.map((a) =>
            editingId === a.id ? (
              <AnnouncementForm
                key={a.id}
                initial={a}
                submitLabel="Сохранить"
                onSubmit={async (draft) => {
                  await update(a.id, draft);
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <Card
                key={a.id}
                item={a}
                isRead={read.has(a.id)}
                onToggle={() => toggle(a.id)}
                editor={editor}
                canDelete={canDelete}
                onEdit={() => setEditingId(a.id)}
                onDelete={() => remove(a.id)}
              />
            ),
          )}

          {feedReady && items.length === 0 && !composing && (
            <p className={styles.empty}>
              {editor
                ? 'Объявлений пока нет. Напиши первое: оно появится у всех, у кого есть доступ к курсу.'
                : 'Объявлений пока нет. Здесь появятся новости курса.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Card({
  item,
  isRead,
  onToggle,
  editor,
  canDelete,
  onEdit,
  onDelete,
}: {
  item: Announcement;
  isRead: boolean;
  onToggle: () => void;
  editor: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}) {
  // Удаление подтверждается на месте (вторым кликом): нативный confirm выбивается
  // из экрана, а объявление видят все ученики курса, так что промах дорогой.
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doDelete() {
    setBusy(true);
    setError(null);
    try {
      await onDelete();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось удалить объявление.');
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <article className={`${styles.card}${isRead ? ` ${styles.cardRead}` : ''}`}>
      {!isRead && <span className={styles.unread} aria-label="Не прочитано" />}
      <div className={styles.date}>{formatAnnouncementDate(item.date)}</div>
      <h2 className={styles.cardTitle}>{item.title}</h2>
      <p className={styles.text}>{item.text}</p>
      <div className={styles.cardFoot}>
        <label className={styles.readRow}>
          <input type="checkbox" checked={isRead} onChange={onToggle} />
          <span className={styles.readBox} aria-hidden="true">
            <svg className={styles.check} viewBox="0 0 24 24" fill="none">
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
          <span className={styles.readLabel}>{isRead ? 'Прочитано' : 'Отметить прочитанным'}</span>
        </label>

        {editor && (
          <div className={styles.editorActions}>
            {confirming ? (
              <>
                <span className={styles.confirmText}>Удалить объявление?</span>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={doDelete}
                  disabled={busy}
                >
                  Да, удалить
                </button>
                <button
                  type="button"
                  className={styles.linkBtn}
                  onClick={() => setConfirming(false)}
                  disabled={busy}
                >
                  Отмена
                </button>
              </>
            ) : (
              <>
                <button type="button" className={styles.linkBtn} onClick={onEdit}>
                  Изменить
                </button>
                {canDelete && (
                  <button
                    type="button"
                    className={styles.dangerBtn}
                    onClick={() => setConfirming(true)}
                  >
                    Удалить
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {error && <p className={styles.formError}>{error}</p>}
    </article>
  );
}

/** Сегодняшняя дата как «YYYY-MM-DD» по местному времени (не UTC: иначе вечером
 *  форма подставляет завтрашний день). */
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Форма объявления: она же карточка ленты, только поля редактируемые. Служит и
 * для новой записи, и для правки существующей (`initial`).
 */
function AnnouncementForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Announcement;
  submitLabel: string;
  onSubmit: (draft: AnnouncementDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(initial?.date ?? today());
  const [title, setTitle] = useState(initial?.title ?? '');
  const [text, setText] = useState(initial?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filled = title.trim() !== '' && text.trim() !== '' && date !== '';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!filled) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ date, title: title.trim(), text: text.trim() });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить объявление.');
      setBusy(false);
    }
  }

  return (
    <form className={`${styles.card} ${styles.formCard}`} onSubmit={submit}>
      <label className="sr-only" htmlFor="ann-date">
        Дата объявления
      </label>
      <input
        id="ann-date"
        type="date"
        className={styles.dateInput}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
      />

      <label className="sr-only" htmlFor="ann-title">
        Заголовок
      </label>
      <input
        id="ann-title"
        type="text"
        className={styles.titleInput}
        placeholder="Заголовок"
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        required
      />

      <label className="sr-only" htmlFor="ann-text">
        Текст объявления
      </label>
      <textarea
        id="ann-text"
        className={styles.textInput}
        placeholder="Текст объявления: что произошло и что делать ученику."
        value={text}
        maxLength={4000}
        rows={5}
        onChange={(e) => setText(e.target.value)}
        required
      />

      {error && <p className={styles.formError}>{error}</p>}

      <div className={styles.formActions}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !filled}>
          {busy ? 'Сохраняем…' : submitLabel}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={busy}>
          Отмена
        </button>
      </div>
    </form>
  );
}
