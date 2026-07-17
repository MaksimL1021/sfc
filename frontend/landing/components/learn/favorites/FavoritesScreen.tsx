'use client';

import { useEffect, useMemo, useState } from 'react';

import { TaskCard } from '@/components/learn/numbers/TaskCard';
import { useFavorites } from '@/lib/favorites';

import styles from './FavoritesScreen.module.css';

/** «19-21» → 19 для сортировки вкладок по номеру. */
const numOf = (cardId: string) => parseInt(cardId, 10) || 0;

/**
 * Раздел «Избранное» (Confluence «Под ключ · Раздел „Избранное"»). Сквозная витрина
 * отмеченных звёздочкой задач: те же карточки, что в гранях, но с полным путём в
 * шапке (`№17 / КР1 / Задача 3`). Локальная шапка `Все · №… · №…` динамическая
 * (номер появляется с первой отметкой, исчезает с последней). Открытая вкладка
 * запоминается (localStorage) — критично из-за прыжков к видео. Снятие звезды тут
 * же убирает карточку; таймкод уводит в исходный блок.
 */
export function FavoritesScreen({ courseId }: { courseId: string }) {
  const { items, ready, remove } = useFavorites(courseId);
  const tabKey = `sfc:fav:${courseId}:tab`;
  const [tab, setTab] = useState<string>('all'); // 'all' | cardId

  useEffect(() => {
    try {
      const t = localStorage.getItem(tabKey);
      if (t) setTab(t);
    } catch {
      /* ignore */
    }
  }, [tabKey]);

  const pick = (t: string) => {
    setTab(t);
    try {
      localStorage.setItem(tabKey, t);
    } catch {
      /* ignore */
    }
  };

  // Номера, где есть отметки — по возрастанию номера.
  const numbers = useMemo(() => {
    const byId = new Map<string, string>();
    for (const it of items) byId.set(it.cardId, it.cardLabel);
    return [...byId.entries()]
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => numOf(a.id) - numOf(b.id));
  }, [items]);

  // Вкладка номера опустела (сняли последнюю звезду) → возвращаемся на «Все».
  useEffect(() => {
    if (ready && tab !== 'all' && !items.some((i) => i.cardId === tab)) {
      setTab('all');
      try {
        localStorage.setItem(tabKey, 'all');
      } catch {
        /* ignore */
      }
    }
  }, [ready, items, tab, tabKey]);

  const shown = tab === 'all' ? items : items.filter((i) => i.cardId === tab);

  return (
    <>
      <div className={styles.local}>
        <div className={`container ${styles.localInner}`}>
          <span className={styles.localTitle}>Избранное</span>
          <div className={styles.tabs} role="tablist" aria-label="Избранное по номерам">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'all'}
              className={`${styles.tab}${tab === 'all' ? ` ${styles.tabOn}` : ''}`}
              onClick={() => pick('all')}
            >
              Все
            </button>
            {numbers.map((n) => (
              <button
                key={n.id}
                type="button"
                role="tab"
                aria-selected={tab === n.id}
                className={`${styles.tab}${tab === n.id ? ` ${styles.tabOn}` : ''}`}
                onClick={() => pick(n.id)}
              >
                {n.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.page}>
        <div className="container">
          {shown.length === 0 ? (
            <div className={styles.empty}>
              <h1 className={styles.emptyTitle}>Пока пусто</h1>
              <p className={styles.emptyText}>
                Отмечай задачи звёздочкой внутри граней номера, и они соберутся здесь, в одном
                месте.
              </p>
            </div>
          ) : (
            <ul className={styles.list}>
              {shown.map((it) => (
                <li key={it.id}>
                  <TaskCard
                    task={{ id: it.id, label: it.taskLabel, kind: it.kind, answer: it.answer }}
                    jump={it.jump}
                    jumpHref={`/learn/${courseId}/numbers/${it.cardId}?face=${it.face}&block=${it.blockId}`}
                    headerLabel={`${it.cardLabel} / ${it.blockTitle} / ${it.taskLabel}`}
                    starred
                    onToggleStar={() => remove(it.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
