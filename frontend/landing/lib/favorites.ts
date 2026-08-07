'use client';

/**
 * Сквозное «Избранное» курса (Confluence «Под ключ · Раздел „Избранное"»). Звезда
 * на карточке задачи (во всех гранях) кладёт задачу сюда; раздел «Избранное»
 * показывает те же карточки с полным путём в шапке.
 *
 * Хранилище — общий прогресс курса (namespace `favorites`), где лежат только id
 * задач. Карточка детерминированно восстанавливается из статических данных курса
 * (`numbers-data`) по id — денормализованные поля в БД не дублируем.
 */

import { useCallback, useMemo } from 'react';

import { useCourseProgress } from './course-progress';
import { getCard, workNameOf, type Face, type TaskKind } from './numbers-data';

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

/** Адрес задачи в id: `${cardId}-${face}-${blockNum}-t${taskNo}`. cardId сам может
 *  содержать дефис (напр. «19-21»), поэтому разбираем с хвоста. */
const FAVORITE_ID_RE = /^(.+)-(kr|dz|new|repeat)-(\d+)-t(\d+)$/;

/**
 * Восстановить карточку «Избранного» из одного id. Данные курса детерминированы
 * (seeded-генерация в `numbers-data`), поэтому денормализовать нечего: имя работы
 * считает `workNameOf`, метку номера — `getCard`. Поля, которые список не рендерит
 * (ответ/таймкод берутся из разбора по месту), оставляем пустыми. Возвращает null,
 * если id не парсится или номера уже нет в курсе — такую отметку просто не
 * показываем.
 */
export function favoriteById(id: string): FavoriteTask | null {
  const m = FAVORITE_ID_RE.exec(id);
  if (!m) return null;
  const [, cardId, faceRaw, blockNo, taskNo] = m;
  const card = getCard(cardId);
  if (!card) return null;
  const face = faceRaw as Face;
  const blockId = `${faceRaw}-${blockNo}`;
  return {
    id,
    cardId,
    cardLabel: card.label,
    face,
    faceLabel: '',
    blockId,
    blockTitle: workNameOf(cardId, face, blockId) ?? '',
    taskLabel: `Задача ${taskNo}`,
    kind: 'kr',
    answer: '',
    jump: '',
  };
}

export function useFavorites(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const ids = flags.favorites;

  const items = useMemo(
    () => [...ids].map(favoriteById).filter((f): f is FavoriteTask => f !== null),
    [ids],
  );

  const has = useCallback((id: string) => ids.has(id), [ids]);

  const toggle = useCallback(
    (fav: FavoriteTask) => setFlag('favorites', fav.id, !ids.has(fav.id)),
    [setFlag, ids],
  );

  const remove = useCallback((id: string) => setFlag('favorites', id, false), [setFlag]);

  return { items, ready, has, toggle, remove };
}
