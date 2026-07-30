'use client';

import { useEffect, useMemo, useState } from 'react';

import { taskIndexOf, useFavorites } from '@/lib/favorites';

import { FavoriteTaskCard } from './FavoriteTaskCard';
import styles from './FavoritesScreen.module.css';

/** «19-21» → 19 для сортировки вкладок по номеру. */
const numOf = (cardId: string) => parseInt(cardId, 10) || 0;

/**
 * Раздел «Избранное» (Confluence «Под ключ · Раздел „Избранное"»). Сквозная витрина
 * отмеченных звёздочкой задач: те же карточки, что в разборе работы, но с полным
 * путём вместо бейджа (`№17 / Классная работа / Тема / Задача 3`). Второй шапки-строки
 * нет: заголовок и фильтр `Все · №… · №…` стоят слева панелью на сером поле, которая
 * стоит всегда, как «Содержание» на странице Python. Набор номеров динамический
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
    <div className={styles.layout}>
      <aside className={styles.panel} aria-label="Избранное по номерам">
        <div className={styles.panelHead}>
          <h1 className={styles.panelTitle}>Избранное</h1>
          <p className={styles.panelSub}>Фильтр по номерам</p>
        </div>
        <div className={styles.navScroll}>
          <div className={styles.tabs} role="tablist" aria-orientation="vertical">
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
      </aside>

      <div className={styles.main}>
        {shown.length === 0 ? (
          <div className={styles.empty}>
            <h2 className={styles.emptyTitle}>Пока пусто</h2>
            <p className={styles.emptyText}>
              Отмечай задачи звёздочкой внутри граней номера, и они соберутся здесь, в одном месте.
            </p>
          </div>
        ) : (
          <ul className={styles.list}>
            {shown.map((it) => (
              <li key={it.id}>
                <FavoriteTaskCard
                  item={it}
                  href={`/learn/${courseId}/numbers/${it.cardId}?face=${it.face}&block=${it.blockId}&task=${taskIndexOf(it)}`}
                  onUnstar={() => remove(it.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
