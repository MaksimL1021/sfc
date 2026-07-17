'use client';

/**
 * Сквозное «Избранное» курса (Confluence «Под ключ · Раздел „Избранное"»). Звезда
 * на карточке задачи (во всех гранях) кладёт задачу сюда; раздел «Избранное»
 * показывает те же карточки с полным путём в шапке. Состояние держим в
 * localStorage per-course; грань и «Избранное» это разные роуты, синхронизируются
 * через localStorage при переходе. Mock, пока нет backend прогресса/состояний.
 */

import { useCallback, useEffect, useState } from 'react';

import type { Face, TaskKind } from './numbers-data';

/** Отмеченная задача: несёт всё, чтобы «Избранное» собрало карточку и путь к ней. */
export type FavoriteTask = {
  /** task.id — уникальный ключ в пределах курса. */
  id: string;
  cardId: string;
  cardLabel: string;
  face: Face;
  faceLabel: string;
  blockId: string;
  blockTitle: string;
  taskLabel: string;
  kind: TaskKind;
  answer: string;
  jump: string;
};

const keyFor = (courseId: string) => `sfc:fav:${courseId}`;

function read(courseId: string): FavoriteTask[] {
  try {
    const raw = localStorage.getItem(keyFor(courseId));
    return raw ? (JSON.parse(raw) as FavoriteTask[]) : [];
  } catch {
    return [];
  }
}

function persist(courseId: string, items: FavoriteTask[]) {
  try {
    localStorage.setItem(keyFor(courseId), JSON.stringify(items));
  } catch {
    /* private mode — просто не сохраняем */
  }
}

export function useFavorites(courseId: string) {
  const [items, setItems] = useState<FavoriteTask[]>([]);
  const [ready, setReady] = useState(false);

  // SSR/первый рендер — пусто (без гидрационного рассинхрона), затем грузим.
  useEffect(() => {
    setItems(read(courseId));
    setReady(true);
  }, [courseId]);

  const has = useCallback((id: string) => items.some((i) => i.id === id), [items]);

  const toggle = useCallback(
    (fav: FavoriteTask) => {
      setItems((prev) => {
        const exists = prev.some((i) => i.id === fav.id);
        const next = exists ? prev.filter((i) => i.id !== fav.id) : [...prev, fav];
        persist(courseId, next);
        return next;
      });
    },
    [courseId],
  );

  const remove = useCallback(
    (id: string) => {
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== id);
        persist(courseId, next);
        return next;
      });
    },
    [courseId],
  );

  return { items, ready, has, toggle, remove };
}
