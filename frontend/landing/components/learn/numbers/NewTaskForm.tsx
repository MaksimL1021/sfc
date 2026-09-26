'use client';

import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { createNewTask } from '@/lib/content-api';
import type { NumberBlock, NumberTemplate } from '@/lib/number-content';

import { CondMarkdown } from './TaskCondition';
// Превью условия берёт ТОТ ЖЕ класс-обёртку, что и карточка задачи у ученика
// (`condText` в NumberScreen.module.css): иначе таблицы и формулы в превью
// выглядели бы иначе, чем на самом экране, и превью теряло бы смысл.
import numberStyles from './NumberScreen.module.css';
import styles from './NewTaskForm.module.css';

/** Слаг блока, который предлагаем, когда в грани NEW ещё ничего нет. */
const DEFAULT_SLUG = 'новый';

/**
 * Форма добавления задачи в грань NEW номера (админка).
 *
 * Шаблон берём из самого номера: где задачи лежат скриншотами, форма по
 * умолчанию просит картинку условия, где расшифрованы в markdown — текст (см.
 * `numberTemplate`). Переключить можно вручную: номера смешанные встречаются.
 *
 * Блок грани («папка» из выгрузки) выбирается из уже существующих в NEW или
 * заводится новый: подномер задачи бэкенд выберет сам, следующий свободный.
 */
export function NewTaskForm({
  number,
  template,
  blocks,
  onCreated,
  onCancel,
}: {
  number: string;
  template: NumberTemplate;
  blocks: NumberBlock[];
  onCreated: () => void;
  onCancel: () => void;
}) {
  const [blockId, setBlockId] = useState<string>(blocks[0]?.id ?? '');
  const [newBlock, setNewBlock] = useState(blocks.length === 0);
  const [newBlockName, setNewBlockName] = useState(DEFAULT_SLUG);
  const [kind, setKind] = useState<'image' | 'text'>(template.condition);
  const [bodyText, setBodyText] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [figure, setFigure] = useState<File | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const granSlug = (newBlock ? newBlockName : blockId).trim();
  const conditionReady = kind === 'image' ? image !== null : bodyText.trim() !== '';
  const ready = granSlug !== '' && conditionReady;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const token = getAccessToken();
    if (token === null) {
      setError('Сессия истекла. Войдите заново.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createNewTask(
        number,
        {
          granSlug,
          answer,
          bodyText: kind === 'text' ? bodyText : '',
          image: kind === 'image' ? image : null,
          figure,
        },
        token,
      );
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось добавить задачу.');
      setBusy(false);
    }
  }

  return (
    <form className={`container ${styles.form}`} onSubmit={submit}>
      <div className={styles.head}>
        <button type="button" className={styles.back} onClick={onCancel}>
          ← К номеру
        </button>
        <h2 className={styles.title}>Новая задача в NEW, номер {number}</h2>
      </div>

      <div className={styles.row}>
        <span className={styles.label}>Блок</span>
        <div className={styles.control}>
          {blocks.length > 0 && (
            <select
              className={styles.select}
              value={newBlock ? '__new' : blockId}
              onChange={(e) => {
                const v = e.target.value;
                setNewBlock(v === '__new');
                if (v !== '__new') setBlockId(v);
              }}
              disabled={busy}
            >
              {blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.badge} · {b.id} ({b.tasks.length})
                </option>
              ))}
              <option value="__new">Новый блок…</option>
            </select>
          )}
          {newBlock && (
            <input
              type="text"
              className={styles.input}
              value={newBlockName}
              maxLength={96}
              placeholder="название блока"
              onChange={(e) => setNewBlockName(e.target.value)}
              disabled={busy}
            />
          )}
        </div>
      </div>

      <div className={styles.row}>
        <span className={styles.label}>Условие</span>
        <div className={styles.control}>
          <div className={styles.kinds}>
            {(['image', 'text'] as const).map((k) => (
              <label key={k} className={styles.kind}>
                <input
                  type="radio"
                  name="kind"
                  checked={kind === k}
                  onChange={() => setKind(k)}
                  disabled={busy}
                />
                <span>{k === 'image' ? 'Картинкой' : 'Текстом'}</span>
              </label>
            ))}
            <span className={styles.hint}>
              в этом номере задачи {template.condition === 'image' ? 'скриншотами' : 'текстом'}
            </span>
          </div>

          {kind === 'image' ? (
            <label className={styles.file}>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                disabled={busy}
              />
              <span>{image ? image.name : 'Выбрать картинку условия'}</span>
            </label>
          ) : (
            <>
              <textarea
                className={styles.textarea}
                value={bodyText}
                rows={8}
                maxLength={20000}
                placeholder="Условие в markdown: таблицы, формулы через $…$, код тройными бэктиками."
                onChange={(e) => setBodyText(e.target.value)}
                disabled={busy}
              />
              {bodyText.trim() !== '' && (
                <div className={styles.preview}>
                  <span className={styles.previewLabel}>Так увидит ученик</span>
                  <div className={numberStyles.condText}>
                    <CondMarkdown>{bodyText}</CondMarkdown>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Иллюстрация: рисунок под текстом условия. Предлагаем, когда условие
          текстом или когда в номере такие картинки уже встречаются. */}
      {(kind === 'text' || template.hasFigures) && (
        <div className={styles.row}>
          <span className={styles.label}>Иллюстрация</span>
          <div className={styles.control}>
            <label className={styles.file}>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => setFigure(e.target.files?.[0] ?? null)}
                disabled={busy}
              />
              <span>{figure ? figure.name : 'Выбрать картинку (необязательно)'}</span>
            </label>
          </div>
        </div>
      )}

      <div className={styles.row}>
        <span className={styles.label}>Ответ</span>
        <div className={styles.control}>
          <input
            type="text"
            className={styles.input}
            value={answer}
            maxLength={4000}
            placeholder="необязательно, можно добавить позже"
            onChange={(e) => setAnswer(e.target.value)}
            disabled={busy}
          />
        </div>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.actions}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !ready}>
          {busy ? 'Добавляем…' : 'Добавить задачу'}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={busy}>
          Отмена
        </button>
        <span className={styles.note}>
          Файл с входными данными можно приложить потом, на карточке задачи.
        </span>
      </div>
    </form>
  );
}
