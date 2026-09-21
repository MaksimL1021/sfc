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

// Скелет статичен в рамках сессии, а от него зависит, куда ведёт клик по шапке
// номера в «Плане» (см. RouteVariants.tsx) — без кэша каждый заход на страницу
// заново ждал бы ответ, и клик в это окно норовил уйти не туда. Держим последний
// ответ на курс в памяти: повторный заход рисует сразу готовое, сеть дёргается в
// фоне только чтобы освежить (тот же приём, что и в number-content.ts).
const skeletonCache = new Map<string, NumberSkeleton[]>();

// Запросы скелета, которые уже в полёте. Потребителей у хука на одной странице
// двое («План» через plan-real и готовность граней через number-stats), они
// монтируются одновременно и до ответа кэш пуст — без этой карты каждый заход
// на «План» дёргал /content/skeleton дважды.
const skeletonInFlight = new Map<string, Promise<NumberSkeleton[]>>();

function loadSkeleton(courseId: string, token: string): Promise<NumberSkeleton[]> {
  const pending = skeletonInFlight.get(courseId);
  if (pending) return pending;
  const request = getSkeleton(courseId, token)
    .then((skeleton) => {
      skeletonCache.set(courseId, skeleton);
      return skeleton;
    })
    .finally(() => {
      skeletonInFlight.delete(courseId);
    });
  skeletonInFlight.set(courseId, request);
  return request;
}

export function useCourseSkeleton(courseId: string) {
  const [skeleton, setSkeleton] = useState<NumberSkeleton[] | null>(
    () => skeletonCache.get(courseId) ?? null,
  );

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setSkeleton([]);
      return;
    }
    let active = true;
    const cached = skeletonCache.get(courseId);
    if (cached) setSkeleton(cached);
    loadSkeleton(courseId, token)
      .then((s) => {
        if (active) setSkeleton(s);
      })
      .catch(() => {
        if (active && !cached) setSkeleton([]);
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
