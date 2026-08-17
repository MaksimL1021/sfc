'use client';

/**
 * Скелет всех номеров курса из сервиса `content`: грани → id блоков (слаги
 * папок-граней). Грузится один раз; на его основе грид и «План» считают реальную
 * готовность (сколько блоков отмечено «пройдено» в namespace `works`, id
 * `<номер>:<слаг-грани>`). Общий примитив, чтобы не дублировать загрузку.
 */

import { useEffect, useState } from 'react';

import { getAccessToken } from './auth-api';
import { getSkeleton, type Face, type NumberSkeleton } from './content-api';

export function useCourseSkeleton(courseId: string) {
  const [skeleton, setSkeleton] = useState<NumberSkeleton[] | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setSkeleton([]);
      return;
    }
    let active = true;
    getSkeleton(courseId, token)
      .then((s) => {
        if (active) setSkeleton(s);
      })
      .catch(() => {
        if (active) setSkeleton([]);
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  const byNumber = new Map<string, Map<Face, string[]>>();
  for (const n of skeleton ?? []) {
    const faces = new Map<Face, string[]>();
    for (const f of n.faces) faces.set(f.face, f.blocks);
    byNumber.set(n.id, faces);
  }

  /** id блоков грани у номера (пустой массив, если нет). */
  const blocksOf = (number: string, face: Face): string[] => byNumber.get(number)?.get(face) ?? [];

  return { ready: skeleton !== null, blocksOf };
}
