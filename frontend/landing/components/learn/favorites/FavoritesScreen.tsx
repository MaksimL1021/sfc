'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { useFavoriteTasks } from '@/lib/favorites';
import { getCard } from '@/lib/numbers-data';

import { FavoriteTaskCard } from './FavoriteTaskCard';
import styles from './FavoritesScreen.module.css';

/** «19-21» → 19 для сортировки вкладок по номеру. */
const numOf = (number: string) => parseInt(number, 10) || 0;

/** Подпись в капсуле: только ведущее число со значком номера. Капсула узкая, и
 *  «№19–21» в неё не влезает: показываем «№19», а полное название номера уходит в
 *  aria-label и подсказку, чтобы диапазон не потерялся. */
const shortLabel = (cardId: string, full: string) => {
  const n = numOf(cardId);
  return n ? `№${n}` : full;
};

/**
 * Раздел «Избранное» (Confluence «Под ключ · Раздел „Избранное"»). Сквозная витрина
 * отмеченных звёздочкой задач: те же карточки, что в разборе работы, но с полным
 * путём вместо бейджа (`№17 / Классная работа / Тема / Задача 3`). Второй шапки-строки
 * нет: фильтр `Все · №5 · №13 …` стоит слева узкой зелёной капсулой-индексом, только
 * номера, без подписей. Набор номеров динамический
 * (номер появляется с первой отметкой, исчезает с последней). Открытая вкладка
 * запоминается (localStorage) — критично из-за прыжков к видео. Снятие звезды тут
 * же убирает карточку; таймкод уводит в исходный блок.
 */
export function FavoritesScreen({ courseId }: { courseId: string }) {
  const { items, ready, remove } = useFavoriteTasks(courseId);
  const tabKey = `sfc:fav:${courseId}:tab`;
  const [tab, setTab] = useState<string>('all'); // 'all' | number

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
    for (const it of items) byId.set(it.number, getCard(it.number)?.label ?? `№${it.number}`);
    return [...byId.entries()]
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => numOf(a.id) - numOf(b.id));
  }, [items]);

  // Вкладка номера опустела (сняли последнюю звезду) → возвращаемся на «Все».
  useEffect(() => {
    if (ready && tab !== 'all' && !items.some((i) => i.number === tab)) {
      setTab('all');
      try {
        localStorage.setItem(tabKey, 'all');
      } catch {
        /* ignore */
      }
    }
  }, [ready, items, tab, tabKey]);

  const shown = tab === 'all' ? items : items.filter((i) => i.number === tab);

  // Номера не влезли в капсулу → внизу показываем стрелку. Считаем по факту, а не по
  // числу номеров: сколько войдёт, зависит от высоты окна.
  const listRef = useRef<HTMLDivElement>(null);
  const [hasMore, setHasMore] = useState(false);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const check = () => setHasMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', check);
      ro.disconnect();
    };
  }, [numbers.length]);

  const scrollMore = () => {
    const el = listRef.current;
    if (el) el.scrollBy({ top: Math.round(el.clientHeight * 0.7), behavior: 'smooth' });
  };

  return (
    <div className={styles.layout}>
      {/* Капсула-индекс: узкий зелёный столбик у левого края, внутри только номера. */}
      <div className={styles.capsule}>
        <div
          className={styles.tabs}
          ref={listRef}
          role="tablist"
          aria-orientation="vertical"
          aria-label="Избранное по номерам"
        >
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
              aria-label={`Номер ${n.label.replace('№', '')}`}
              title={n.label}
              onClick={() => pick(n.id)}
            >
              {shortLabel(n.id, n.label)}
            </button>
          ))}
        </div>

        {/* Стрелка лежит ПОВЕРХ капсулы, а не внутри прокручиваемого списка: иначе
            она уезжала бы вместе с номерами. Гаснет, когда домотано до конца. */}
        {hasMore && (
          <button
            type="button"
            className={styles.more}
            onClick={scrollMore}
            aria-label="Показать остальные номера"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        )}
      </div>

      <div
        className={`${styles.main}${!ready || shown.length === 0 ? ` ${styles.mainEmpty}` : ''}`}
      >
        {/* Заголовка на экране нет: раздел и так назван в шапке курса. Для скринридера
            и структуры документа он остаётся, скрытый визуально. */}
        <h1 className={styles.srOnly}>Избранное</h1>

        {!ready ? (
          // Пока не пришёл ни прогресс, ни содержимое отмеченных номеров, НЕ показываем
          // «Нет избранных задач» — иначе список при каждом заходе на секунду мелькает
          // пустым, а потом резко наполняется. Лучше нейтральная загрузка.
          <div className={styles.empty} aria-busy="true">
            <p className={styles.emptyTitle}>Загрузка…</p>
          </div>
        ) : shown.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyStar} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9L3.42 9.63l5.93-.86z" />
              </svg>
            </span>
            <p className={styles.emptyTitle}>Нет избранных задач</p>
            <p className={styles.emptyText}>
              Отмечай задачи звёздочкой внутри граней номера, и они соберутся здесь, в одном месте.
            </p>
          </div>
        ) : (
          <ul className={styles.list}>
            {shown.map((it) => (
              <li key={it.id}>
                <FavoriteTaskCard
                  info={it}
                  href={`/learn/${courseId}/numbers/${it.number}?face=${it.face}&block=${it.block.id}&task=${it.index + 1}`}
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
