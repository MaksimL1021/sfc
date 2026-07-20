'use client';

/**
 * Ручная отметка «пройдено» на работах номера (грани КР и NEW). В отличие от
 * ДЗ/Повторения, где статус считается автоматически по прогрессу, здесь ученик
 * сам ставит галочку в блоке работы, чтобы отметить, что прошёл все задачи.
 * Храним множество id работ per-course в localStorage (mock, пока нет backend
 * прогресса). Паттерн повторяет useFavorites.
 */

import { useCallback, useEffect, useState } from 'react';

const keyFor = (courseId: string) => `sfc:done:${courseId}`;

function read(courseId: string): string[] {
  try {
    const raw = localStorage.getItem(keyFor(courseId));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function persist(courseId: string, ids: string[]) {
  try {
    localStorage.setItem(keyFor(courseId), JSON.stringify(ids));
  } catch {
    /* private mode — просто не сохраняем */
  }
}

export function useWorksDone(courseId: string) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  // SSR/первый рендер — пусто (без гидрационного рассинхрона), затем грузим.
  useEffect(() => {
    setIds(read(courseId));
    setReady(true);
  }, [courseId]);

  const has = useCallback((id: string) => ids.includes(id), [ids]);

  const toggle = useCallback(
    (id: string) => {
      setIds((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
        persist(courseId, next);
        return next;
      });
    },
    [courseId],
  );

  return { ready, has, toggle };
}
