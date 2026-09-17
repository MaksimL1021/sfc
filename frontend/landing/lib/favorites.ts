'use client';

/**
 * Сквозное «Избранное» курса (Confluence «Под ключ · Раздел „Избранное"»). Звезда
 * на карточке задачи (во всех гранях всех номеров) кладёт задачу сюда; раздел
 * «Избранное» показывает те же карточки с полным путём в шапке.
 *
 * Хранилище — общий прогресс курса (namespace `favorites`), где лежат только id
 * задач. id задачи — это `ContentTask.id` сервиса content, вида
 * `numbers/<номер>/<слаг-грани>/<подномер>.png`: он уже несёт номер и грань, поэтому
 * карточку для «Избранного» просто перезапрашиваем у content по этим id, ничего
 * своего не денормализуем.
 */

import { useEffect, useMemo, useState } from 'react';

import { getAccessToken } from './auth-api';
import { getNumberContent, type ContentTask, type Face } from './content-api';
import { toFaces, type NumberBlock, type NumberFace } from './number-content';
import { useCourseProgress } from './course-progress';

/** Разобранные части id задачи: номер и слаг-грани нужны, чтобы перезапросить
 *  содержимое номера и найти задачу в нём. */
export interface FavoriteRef {
  id: string;
  number: string;
  granSlug: string;
}

const ID_RE = /^numbers\/([^/]+)\/([^/]+)\/\d+\.[a-z0-9]+$/i;

export function parseFavoriteId(id: string): FavoriteRef | null {
  const m = ID_RE.exec(id);
  if (!m) return null;
  const [, number, granSlug] = m;
  return { id, number, granSlug };
}

/** Отметки текущего пользователя: только id + toggle/remove, без содержимого задач
 *  (за ним — {@link useFavoriteTasks}). Годится и для одной звезды на карточке
 *  (нужен только `has`/`toggle`), не тянет лишний фетч контента. */
export function useFavorites(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const ids = flags.favorites;

  const has = (id: string) => ids.has(id);
  const toggle = (id: string) => setFlag('favorites', id, !ids.has(id));
  const remove = (id: string) => setFlag('favorites', id, false);

  return { ids, ready, has, toggle, remove };
}

/** Одна отмеченная задача с реальным содержимым — то, что «Избранное» рисует
 *  карточкой (условие/ответ/скачивание, как в разборе номера). */
export interface FavoriteTaskInfo {
  id: string;
  number: string;
  face: Face;
  block: NumberBlock;
  /** 0-based позиция задачи в блоке — совпадает с степпером разбора (index+1). */
  index: number;
  task: ContentTask;
}

/** Отметки + их реальное содержимое, для экрана «Избранное». Перезапрашивает
 *  content по каждому номеру, где есть хоть одна отметка (тот же запрос, что и
 *  страница номера, — контент раз выгружен, дальше рендерится из ответа). Отметка
 *  на задачу, которой больше нет в номере (или номер ещё не отдал контент),
 *  молча пропускается — так безопаснее, чем падать на рассинхроне. */
export function useFavoriteTasks(courseId: string) {
  const { ids, ready: favReady, remove } = useFavorites(courseId);

  const refs = useMemo(
    () => [...ids].map(parseFavoriteId).filter((r): r is FavoriteRef => r !== null),
    [ids],
  );
  const numbers = useMemo(
    () =>
      [...new Set(refs.map((r) => r.number))].sort((a, b) =>
        a.localeCompare(b, 'ru', { numeric: true }),
      ),
    [refs],
  );
  const numbersKey = numbers.join(',');

  const [byNumber, setByNumber] = useState<Map<string, NumberFace[]>>(new Map());
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useEffect(() => {
    if (numbers.length === 0) {
      setByNumber(new Map());
      setLoadedKey(numbersKey);
      return;
    }
    const token = getAccessToken();
    if (!token) return;
    let active = true;
    Promise.all(
      numbers.map((n) =>
        getNumberContent(courseId, n, token).then((detail) => [n, toFaces(detail.tasks)] as const),
      ),
    )
      .then((pairs) => {
        if (!active) return;
        setByNumber(new Map(pairs));
        setLoadedKey(numbersKey);
      })
      .catch(() => {
        if (active) setLoadedKey(numbersKey); // не блокируем экран вечной загрузкой
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ключ уже содержит все номера
  }, [numbersKey, courseId]);

  const items = useMemo(() => {
    const out: FavoriteTaskInfo[] = [];
    for (const ref of refs) {
      const faces = byNumber.get(ref.number);
      if (!faces) continue;
      for (const fg of faces) {
        const block = fg.blocks.find((b) => b.id === ref.granSlug);
        if (!block) continue;
        const index = block.tasks.findIndex((t) => t.id === ref.id);
        if (index === -1) continue;
        out.push({
          id: ref.id,
          number: ref.number,
          face: fg.face,
          block,
          index,
          task: block.tasks[index],
        });
        break;
      }
    }
    return out;
  }, [refs, byNumber]);

  return { items, ready: favReady && loadedKey === numbersKey, remove };
}
