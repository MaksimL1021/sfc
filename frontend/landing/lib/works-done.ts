'use client';

/**
 * Ручная отметка «пройдено» на работах номера (грани КР и NEW), namespace `works`.
 * В отличие от ДЗ/Повторения, где статус считается автоматически по прогрессу,
 * здесь ученик сам ставит галочку в блоке работы. Тонкий адаптер над общим
 * прогрессом курса.
 */

import { useCallback } from 'react';

import { useCourseProgress } from './course-progress';

export function useWorksDone(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const works = flags.works;

  const has = useCallback((id: string) => works.has(id), [works]);
  const toggle = useCallback(
    (id: string) => setFlag('works', id, !works.has(id)),
    [setFlag, works],
  );

  return { ready, has, toggle };
}
