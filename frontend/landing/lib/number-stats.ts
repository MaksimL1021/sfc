'use client';

/**
 * Готовность номеров по граням для сетки «Номера»: по реальному скелету из сервиса
 * `content` (грани → id блоков) и реальным отметкам «пройдено» (namespace `works`,
 * id `<номер>:<слаг-грани>` — те же, что ставит страница номера). Скелет грузится
 * один раз на весь курс; отметки уже держит общий стор прогресса.
 */

import { useEffect, useState } from 'react';

import { getAccessToken } from './auth-api';
import { getSkeleton, type Face, type NumberSkeleton } from './content-api';
import { useWorksDone } from './works-done';

const FACE_ORDER: Face[] = ['kr', 'dz', 'repeat', 'new'];
const FACE_SHORT: Record<Face, string> = { kr: 'КР', dz: 'ДЗ', repeat: 'Повт', new: 'NEW' };

export interface FaceStat {
  key: Face;
  short: string;
  solved: number;
  total: number;
}

export function useNumberStats(courseId: string) {
  const works = useWorksDone(courseId);
  const [skeleton, setSkeleton] = useState<NumberSkeleton[] | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setSkeleton([]);
      return;
    }
    let active = true;
    getSkeleton(token)
      .then((s) => {
        if (active) setSkeleton(s);
      })
      .catch(() => {
        if (active) setSkeleton([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const byNumber = new Map<string, NumberSkeleton>();
  for (const n of skeleton ?? []) byNumber.set(n.id, n);

  const statsFor = (cardId: string): FaceStat[] => {
    const faces = byNumber.get(cardId)?.faces ?? [];
    return FACE_ORDER.map((face) => {
      const blocks = faces.find((f) => f.face === face)?.blocks ?? [];
      const solved = blocks.filter((b) => works.has(`${cardId}:${b}`)).length;
      return { key: face, short: FACE_SHORT[face], solved, total: blocks.length };
    });
  };

  return { ready: skeleton !== null && works.ready, statsFor };
}
