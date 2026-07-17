'use client';

import { useEffect, useMemo, useState } from 'react';

import { FAVORITES_SEED, type FavTask } from '@/lib/favorites-data';

import styles from './FavoritesScreen.module.css';

/**
 * Course-interior «Избранное» — a cross-course showcase of starred task cards.
 * Spec: Confluence «Под ключ · Раздел „Избранное"». Local second row is
 * DYNAMIC: «Все» plus only the numbers that still have starred tasks; a number
 * appears with the first star and vanishes with the last. Default «Все», last
 * tab remembered (jumps to the source video are why position memory matters —
 * spec calls it critical). Cards inherit their type from the source грань
 * (КР/ДЗ); the only difference from граней is the full path in the card header.
 * Un-starring removes the card immediately and drops the number from the row
 * once its last star is gone. Starring across граней is seeded here until the
 * course service is wired; removals persist to localStorage.
 */
type Tab = 'all' | number;

export function FavoritesScreen({ courseId }: { courseId: string }) {
  const removedKey = `sfc:fav:${courseId}:removed`;
  const tabKey = `sfc:fav:${courseId}:tab`;

  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<Tab>('all');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const r = localStorage.getItem(removedKey);
      if (r) setRemoved(new Set(JSON.parse(r) as string[]));
      const t = localStorage.getItem(tabKey);
      if (t && t !== 'all') setTab(Number(t));
    } catch {
      /* private mode / bad JSON — дефолты */
    }
    setReady(true);
  }, [removedKey, tabKey]);

  const favorites = useMemo(() => FAVORITES_SEED.filter((f) => !removed.has(f.id)), [removed]);
  const numbers = useMemo(
    () => [...new Set(favorites.map((f) => f.number))].sort((a, b) => a - b),
    [favorites],
  );

  // Если запомненная вкладка-номер опустела (сняли последнюю звезду) — «Все».
  const activeTab: Tab = tab !== 'all' && !numbers.includes(tab) ? 'all' : tab;

  const pick = (t: Tab) => {
    setTab(t);
    try {
      localStorage.setItem(tabKey, String(t));
    } catch {
      /* ignore */
    }
  };

  const remove = (id: string) => {
    setRemoved((prev) => {
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(removedKey, JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const shown = activeTab === 'all' ? favorites : favorites.filter((f) => f.number === activeTab);

  return (
    <>
      <div className={styles.local}>
        <div className={`container ${styles.localInner}`}>
          <div className={styles.tabs} role="tablist" aria-label="Избранное по номерам">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              className={`${styles.tab}${activeTab === 'all' ? ` ${styles.tabOn}` : ''}`}
              onClick={() => pick('all')}
            >
              Все
            </button>
            {numbers.map((n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={activeTab === n}
                className={`${styles.tab}${activeTab === n ? ` ${styles.tabOn}` : ''}`}
                onClick={() => pick(n)}
              >
                №{n}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.page}>
        <div className="container">
          <header className={styles.head}>
            <h1 className={styles.title}>Избранное</h1>
            <p className={styles.lead}>
              Задачи, которые ты отметил звёздочкой по всему курсу. Снимаешь звезду, карточка сразу
              уходит.
            </p>
          </header>

          {favorites.length === 0 ? (
            <div className={styles.emptyState}>
              Пока пусто. Отмечай задачи звёздочкой в номерах, и они соберутся здесь, чтобы
              вернуться к ним одним касанием.
            </div>
          ) : (
            <div className={styles.list} aria-busy={!ready}>
              {shown.map((f) => (
                <FavoriteCard key={f.id} task={f} onRemove={() => remove(f.id)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

type Verdict = 'correct' | 'incorrect' | 'empty';

/**
 * Карточка задачи в Избранном. Как в гранях, но с полным путём в шапке и звездой
 * снятия. КР-тип: решение с ответом в конце, без ввода. ДЗ-тип: поле ввода +
 * «Ответить», решение без ответа. (Тот же контракт, что у карточки грани; когда
 * появится общий компонент задачи, свести к нему.)
 */
function FavoriteCard({ task, onRemove }: { task: FavTask; onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [verdict, setVerdict] = useState<Verdict | null>(null);

  const path = `${task.numberLabel} / ${task.face} / ${task.taskLabel}`;
  const check = () => {
    const v = value.trim();
    setVerdict(!v ? 'empty' : v === task.answer ? 'correct' : 'incorrect');
  };

  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <span className={styles.path}>{path}</span>
        <button
          type="button"
          className={styles.star}
          onClick={onRemove}
          aria-label={`Убрать ${path} из избранного`}
          title="Убрать из избранного"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.6l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.9l-5.8 3.05 1.11-6.46-4.7-4.58 6.49-.94z" />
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
            <button type="button" className="btn btn-outline btn-sm" onClick={check}>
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
          <button type="button" className={styles.tc}>
            смотреть в видео с {task.jump}
          </button>
          <p className={styles.solText}>
            Здесь будет разбор этой задачи. Тело и решение появятся позже, пока спека держит их
            заглушкой.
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
