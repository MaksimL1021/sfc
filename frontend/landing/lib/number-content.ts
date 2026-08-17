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

import { useEffect, useState } from 'react';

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

/** Натуральное сравнение слагов, чтобы «кр10» шёл после «кр2», а не после «кр1». */
function compareNatural(a: string, b: string): number {
  return a.localeCompare(b, 'ru', { numeric: true });
}

function toFaces(tasks: ContentTask[]): NumberFace[] {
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

export function useNumberContent(courseId: string, number: string) {
  const [faces, setFaces] = useState<NumberFace[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setFaces([]);
      return;
    }
    let active = true;
    setFaces(null);
    setError(false);
    getNumberContent(courseId, number, token)
      .then((detail) => {
        if (active) setFaces(toFaces(detail.tasks));
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [courseId, number]);

  return { faces, ready: faces !== null, error };
}
