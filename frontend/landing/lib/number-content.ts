'use client';

/**
 * Реальная структура одного номера из сервиса `content` (источник истины —
 * выгрузка Google Drive). Задачи группируются в грани (КР/ДЗ/NEW/Повторение) и
 * внутри грани в блоки по папке-грани из выгрузки (`gran_slug`): сколько блоков и
 * повторений на Диске, столько и показываем. Порядок блоков — натуральный по слагу
 * (кр1 < кр2 < кр10); человекочитаемый порядок/названия придут позже из админки.
 *
 * Прежний мок (`numbers-data`, `plan-data`) к действительности отношения не имеет;
 * страница номера строится только отсюда.
 */

import { useCallback, useEffect, useState } from 'react';

import { getAccessToken } from './auth-api';
import { getNumberContent, type ContentTask, type Face } from './content-api';

const FACE_ORDER: Face[] = ['kr', 'dz', 'new', 'repeat'];
const FACE_BADGE: Record<Face, string> = { kr: 'КР', dz: 'ДЗ', new: 'NEW', repeat: 'Повт' };

/** Блок грани = одна папка-грань из выгрузки. `id` (слаг) стабилен в рамках номера
 *  и служит ключом отметки «пройдено». */
export interface NumberBlock {
  id: string;
  badge: string;
  tasks: ContentTask[];
}

export interface NumberFace {
  face: Face;
  blocks: NumberBlock[];
}

// toFaces экспортирован отдельно — избранному (lib/favorites.ts) нужна та же
// группировка задач по грани/блоку для нескольких номеров сразу, не через хук.

/**
 * Как в этом номере обычно оформлены задачи. Нужно админке: форма добавления
 * задачи в NEW должна предлагать то же, что уже есть в номере, — где задачи
 * скриншотами, там картинку, где расшифрованы в markdown, там текст.
 */
export interface NumberTemplate {
  condition: 'image' | 'text';
  /** Встречается ли у задач номера картинка-иллюстрация рядом с текстом. */
  hasFigures: boolean;
}

export function numberTemplate(faces: NumberFace[] | null): NumberTemplate {
  let text = 0;
  let image = 0;
  let figures = 0;
  for (const group of faces ?? []) {
    for (const block of group.blocks) {
      for (const task of block.tasks) {
        if (task.body_text) text += 1;
        else image += 1;
        if (task.figure_url) figures += 1;
      }
    }
  }
  return { condition: text > image ? 'text' : 'image', hasFigures: figures > 0 };
}

/** Натуральное сравнение слагов, чтобы «кр10» шёл после «кр2», а не после «кр1». */
function compareNatural(a: string, b: string): number {
  return a.localeCompare(b, 'ru', { numeric: true });
}

export function toFaces(tasks: ContentTask[]): NumberFace[] {
  const byFaceGran = new Map<Face, Map<string, ContentTask[]>>();
  for (const task of tasks) {
    if (task.face === null) continue;
    const grans = byFaceGran.get(task.face) ?? new Map<string, ContentTask[]>();
    const list = grans.get(task.gran_slug) ?? [];
    list.push(task);
    grans.set(task.gran_slug, list);
    byFaceGran.set(task.face, grans);
  }
  return FACE_ORDER.filter((face) => byFaceGran.has(face)).map((face) => {
    const grans = byFaceGran.get(face) ?? new Map<string, ContentTask[]>();
    const slugs = [...grans.keys()].sort(compareNatural);
    const blocks: NumberBlock[] = slugs.map((slug, i) => ({
      id: slug,
      badge: slugs.length > 1 ? `${FACE_BADGE[face]}${i + 1}` : FACE_BADGE[face],
      tasks: (grans.get(slug) ?? []).slice().sort((a, b) => a.subnumber - b.subnumber),
    }));
    return { face, blocks };
  });
}

// Контент номера статичный, а его запрос платит round-trip (фетч + хоп content→access).
// Держим уже загруженные номера в памяти на всю сессию: повторное открытие рисуется
// мгновенно из кэша, а сеть дёргается в фоне только чтобы освежить (stale-while-revalidate).
const contentCache = new Map<string, NumberFace[]>();

export function useNumberContent(courseId: string, number: string) {
  const cacheKey = `${courseId}:${number}`;
  const [faces, setFaces] = useState<NumberFace[] | null>(() => contentCache.get(cacheKey) ?? null);
  const [error, setError] = useState(false);
  // Счётчик попыток: кнопка «Повторить» на экране ошибки перезапускает эффект.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setFaces([]);
      return;
    }
    let active = true;
    const cached = contentCache.get(cacheKey);
    // Есть кэш — показываем сразу и не гасим экран спиннером, обновимся молча.
    setFaces(cached ?? null);
    setError(false);
    getNumberContent(courseId, number, token)
      .then((detail) => {
        const next = toFaces(detail.tasks);
        contentCache.set(cacheKey, next);
        if (active) setFaces(next);
      })
      .catch(() => {
        if (active && !cached) setError(true);
      });
    return () => {
      active = false;
    };
  }, [courseId, number, cacheKey, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { faces, ready: faces !== null, error, reload };
}
