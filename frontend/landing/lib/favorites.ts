'use client';

/**
 * Сквозное «Избранное» курса (Confluence «Под ключ · Раздел „Избранное"»). Звезда
 * на карточке задачи (во всех гранях) кладёт задачу сюда; раздел «Избранное»
 * показывает те же карточки с полным путём в шапке. Состояние держим в
 * localStorage per-course; грань и «Избранное» это разные роуты, синхронизируются
 * через localStorage при переходе. Mock, пока нет backend прогресса/состояний.
 */

import { useCallback, useEffect, useState } from 'react';

import { CARDS, workNameOf, type Face, type TaskKind } from './numbers-data';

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

/** id отметки — адрес задачи целиком. Номер в нём обязателен: «КР1, задача 7» есть
 *  у каждого номера курса, и без него отметки из разных номеров схлопнулись бы в одну. */
export function favoriteId(cardId: string, blockId: string, taskNo: number): string {
  return `${cardId}-${blockId}-t${taskNo}`;
}

/** Порядковый номер задачи внутри работы (1-based). Отдельным полем не хранится:
 *  id отметки и есть адрес задачи, номер идёт в нём хвостом «…-t7». Нужен диплинку
 *  из «Избранного», иначе разбор всегда открывался бы на первой задаче. */
export function taskIndexOf(fav: FavoriteTask): number {
  const m = /-t(\d+)$/.exec(fav.id);
  return m ? Number(m[1]) : 1;
}

/**
 * ФИКСТУРА: демо-набор отметок, по одной задаче на каждый номер курса, попеременно
 * из классной работы и домашнего задания. Нужен, чтобы раздел было видно на длинном
 * списке номеров, пока звёздочки не приходят с бэка. Ставится один раз, при первом
 * заходе в курс; снятые звёзды обратно не возвращаются (пустой список это тоже
 * сохранённое состояние). Уходит вместе с остальным mock-прогрессом.
 */
function seed(): FavoriteTask[] {
  return CARDS.map((card, i) => {
    const face: Face = i % 2 === 0 ? 'kr' : 'dz';
    const blockId = `${face}-1`;
    const taskNo = ((i * 3) % 10) + 1;
    return {
      id: favoriteId(card.id, blockId, taskNo),
      cardId: card.id,
      cardLabel: card.label,
      face,
      faceLabel: face === 'kr' ? 'КР' : 'ДЗ',
      blockId,
      blockTitle: workNameOf(card.id, face, blockId) ?? '',
      taskLabel: `Задача ${taskNo}`,
      kind: face as TaskKind,
      answer: String(10 + ((i * 7) % 90)),
      jump: `0${1 + (i % 8)}:${String((i * 13) % 60).padStart(2, '0')}`,
    };
  });
}

const keyFor = (courseId: string) => `sfc:fav:${courseId}`;

/** Отметка о том, какая версия фикстуры уже подмешана в этот курс. Без неё демо-набор
 *  не появлялся у тех, кто успел поставить хоть одну звезду руками: ключ отметок уже
 *  существовал, и «первого захода» больше не случалось. */
const seedKeyFor = (courseId: string) => `sfc:fav:${courseId}:seed`;
const SEED_VERSION = '1';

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

/**
 * Загрузка отметок курса: чиним старые id, один раз подмешиваем демо-набор.
 *
 * Старый формат id был без номера («kr-1-t7»), поэтому одна и та же задача разных
 * номеров считалась одной отметкой. Переписываем такие id на адрес целиком, иначе
 * звезда на странице разбора не сходится с записью в «Избранном».
 *
 * Фикстура подмешивается к тому, что уже есть, и только пока не проставлена отметка
 * версии. Свои звёзды ученика при этом не трогаются, а снятые демо-задачи обратно
 * не возвращаются.
 */
function load(courseId: string): FavoriteTask[] {
  const stored = read(courseId).map((it) => {
    const id = favoriteId(it.cardId, it.blockId, taskIndexOf(it));
    return id === it.id ? it : { ...it, id };
  });

  let seeded = false;
  try {
    seeded = localStorage.getItem(seedKeyFor(courseId)) === SEED_VERSION;
  } catch {
    seeded = true; // localStorage недоступен — фикстуру просто не подмешиваем
  }
  if (seeded) return stored;

  const have = new Set(stored.map((it) => it.id));
  const next = [...stored, ...seed().filter((f) => !have.has(f.id))];
  persist(courseId, next);
  try {
    localStorage.setItem(seedKeyFor(courseId), SEED_VERSION);
  } catch {
    /* ignore */
  }
  return next;
}

export function useFavorites(courseId: string) {
  const [items, setItems] = useState<FavoriteTask[]>([]);
  const [ready, setReady] = useState(false);

  // SSR/первый рендер — пусто (без гидрационного рассинхрона), затем грузим.
  useEffect(() => {
    setItems(load(courseId));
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
