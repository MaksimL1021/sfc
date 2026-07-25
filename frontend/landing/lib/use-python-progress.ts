'use client';

/**
 * Ручные отметки «пройдено» на ПОДБЛОКАХ курса «Python с нуля» (страница
 * /learn/[courseId]/python). Галочка на БЛОКЕ считается автоматически, когда
 * отмечены все его подблоки (см. isBlockComplete в python-course).
 *
 * Хранилище — localStorage, отдельный неймспейс `sfc:python:${courseId}:done`,
 * чтобы не пересекаться с отметками работ номеров (`sfc:done:*`) и маршрута
 * (`sfc:plan:*`). Backend прогресса пока нет — паттерн повторяет useWorksDone.
 */

import { useCallback, useEffect, useState } from 'react';

const keyFor = (courseId: string) => `sfc:python:${courseId}:done`;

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

export function usePythonProgress(courseId: string) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  // SSR/первый рендер — пусто (без гидрационного рассинхрона), затем грузим.
  useEffect(() => {
    setDone(new Set(read(courseId)));
    setReady(true);
  }, [courseId]);

  const toggle = useCallback(
    (id: string) => {
      setDone((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        persist(courseId, [...next]);
        return next;
      });
    },
    [courseId],
  );

  return { ready, done, toggle };
}
