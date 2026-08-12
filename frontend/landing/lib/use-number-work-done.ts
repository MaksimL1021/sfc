'use client';

/**
 * Единая отметка «пройдено» для работы номера: страница одного номера
 * (/learn/[courseId]/numbers/[num]) и сетка «Номера» (нужна сразу по всем карточкам,
 * поэтому `cardId` — аргумент вызова, а не самого хука).
 *
 * КР/ДЗ используют тот же неймспейс и id, что и шаги «КР»/«ДЗ» в маршруте «Плана»
 * (`itemId`, namespace `plan`) — отметка тут и там одна и та же запись прогресса, а
 * не два независимых чекбокса (как раньше). У Повторения и NEW аналога в маршруте
 * нет, поэтому они остаются в своём неймспейсе `works` (`workProgressId`).
 */

import { useCallback } from 'react';

import { itemId, type Face as PlanFace } from './plan-data';
import { usePlanDone } from './plan-done';
import { workProgressId, type Face } from './numbers-data';
import { useWorksDone } from './works-done';

function isKrDz(face: Face): face is PlanFace {
  return face === 'kr' || face === 'dz';
}

export function useNumberWorkDone(courseId: string) {
  const plan = usePlanDone(courseId);
  const works = useWorksDone(courseId);

  const isDone = useCallback(
    (cardId: string, face: Face, blockId: string, index: number) =>
      isKrDz(face)
        ? plan.done.has(itemId(cardId, face, index))
        : works.has(workProgressId(cardId, blockId)),
    [plan.done, works],
  );

  const toggle = useCallback(
    (cardId: string, face: Face, blockId: string, index: number) => {
      if (isKrDz(face)) plan.toggle(itemId(cardId, face, index));
      else works.toggle(workProgressId(cardId, blockId));
    },
    [plan, works],
  );

  return { ready: plan.ready && works.ready, isDone, toggle };
}
