'use client';

/**
 * Отметки «пройдено» на шагах маршрута «Плана»: КР/ДЗ номеров (`17:kr:0`),
 * Python-подблоки (`pysub:…`) и информационные блоки (`info:welcome`).
 *
 * Ключ хранения тот же, что был у PlanScreen (`sfc:plan:<курс>:done`), поэтому
 * уже проставленные галочки не теряются. Хук вынесен из PlanScreen, чтобы то же
 * множество читала страница информационного блока: отметка на странице должна
 * сразу отражаться на «Плане» и наоборот. Отдельное от `useWorksDone` хранилище:
 * там отметки работ внутри номера, здесь — шаги маршрута.
 */

import { useCallback, useEffect, useState } from 'react';

const keyFor = (courseId: string) => `sfc:plan:${courseId}:done`;

function read(courseId: string): Set<string> {
  try {
    const raw = localStorage.getItem(keyFor(courseId));
    return new Set(raw ? (JSON.parse(raw) as unknown[]).map(String) : []);
  } catch {
    return new Set();
  }
}

export function usePlanDone(courseId: string) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  // SSR/первый рендер — пусто (иначе разошлась бы гидрация), затем грузим.
  useEffect(() => {
    setDone(read(courseId));
    setReady(true);
  }, [courseId]);

  const toggle = useCallback(
    (id: string) => {
      setDone((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        try {
          localStorage.setItem(keyFor(courseId), JSON.stringify([...next]));
        } catch {
          /* private mode — просто не сохраняем */
        }
        return next;
      });
    },
    [courseId],
  );

  return { done, ready, toggle };
}
