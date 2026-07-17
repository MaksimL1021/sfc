/**
 * Mock curriculum data for the course-interior «План» screen (flagship
 * «ЕГЭ по информатике под ключ»). Placeholder until the real course service
 * exposes the roadmap. Spec: Confluence «Страница „План“ — курс …».
 *
 * Model choices made here (spec left these open, see the page's «Открытые вопросы»):
 *  - the roadmap tracks completion per NUMBER (one галочка); a checked number
 *    contributes its КР and ДЗ counts to the «У тебя» stat, so Номера/КР/ДЗ move
 *    together. Splitting КР/ДЗ completion is deferred.
 *  - stages are thematic groups of numbers (not a flat list).
 *  - exact recommended targets per score are placeholders (real numbers TBD);
 *    they are computed from the per-number КР/ДЗ table below, not hardcoded.
 */

export type Score = '65' | '75' | '85' | '95';

/** Target-score switcher options, low to high. */
export const SCORES: { value: Score; label: string }[] = [
  { value: '65', label: '65+' },
  { value: '75', label: '75+' },
  { value: '85', label: '85+' },
  { value: '95', label: '95+' },
];

/** Первый заход открывается на 95+ (максимально полный маршрут). */
export const DEFAULT_SCORE: Score = '95';

/** Per-number weight: how many КР, ДЗ and Python-tasks a number contains (a
 * number is a container, not 1:1 with these). Placeholder counts. Python (py)
 * is heavier on the programming-side numbers, near zero on the early ones. */
type NumberSpec = { n: number; kr: number; dz: number; py: number };

const NUMBERS: NumberSpec[] = [
  { n: 1, kr: 1, dz: 1, py: 0 }, { n: 2, kr: 1, dz: 1, py: 0 }, { n: 3, kr: 2, dz: 1, py: 1 },
  { n: 4, kr: 1, dz: 2, py: 1 }, { n: 5, kr: 2, dz: 1, py: 1 }, { n: 6, kr: 2, dz: 2, py: 1 },
  { n: 7, kr: 1, dz: 1, py: 0 }, { n: 8, kr: 2, dz: 1, py: 1 }, { n: 9, kr: 1, dz: 2, py: 1 },
  { n: 10, kr: 2, dz: 2, py: 1 }, { n: 11, kr: 2, dz: 1, py: 1 }, { n: 12, kr: 1, dz: 1, py: 0 },
  { n: 13, kr: 2, dz: 2, py: 1 }, { n: 14, kr: 1, dz: 1, py: 0 }, { n: 15, kr: 2, dz: 1, py: 1 },
  { n: 16, kr: 2, dz: 2, py: 1 }, { n: 17, kr: 3, dz: 2, py: 2 }, { n: 18, kr: 2, dz: 2, py: 2 },
  { n: 19, kr: 1, dz: 1, py: 1 }, { n: 20, kr: 2, dz: 1, py: 2 }, { n: 21, kr: 1, dz: 2, py: 1 },
  { n: 22, kr: 2, dz: 2, py: 2 }, { n: 23, kr: 3, dz: 2, py: 2 }, { n: 24, kr: 2, dz: 3, py: 2 },
  { n: 25, kr: 2, dz: 2, py: 2 }, { n: 26, kr: 3, dz: 2, py: 2 }, { n: 27, kr: 3, dz: 3, py: 3 },
];

const BY_N = new Map<number, NumberSpec>(NUMBERS.map((s) => [s.n, s]));

/** Thematic stages of the roadmap (открытый вопрос — выбрано тематическое деление). */
export const STAGES: { title: string; numbers: number[] }[] = [
  { title: 'Основы', numbers: [1, 2, 3, 4, 5] },
  { title: 'Логика и системы счисления', numbers: [6, 7, 8, 9, 10] },
  { title: 'Алгоритмы и автоматы', numbers: [11, 12, 13, 14, 15, 16] },
  { title: 'Программирование', numbers: [17, 18, 19, 20, 21, 22] },
  { title: 'Финальные задачи', numbers: [23, 24, 25, 26, 27] },
];

/** Recommended route per target score: which numbers are in the plan. Higher
 * score => more numbers. Placeholder selection. */
const EXCLUDED: Record<Score, number[]> = {
  '95': [],
  '85': [7, 14, 19],
  '75': [2, 7, 12, 14, 19, 21],
  '65': [2, 4, 7, 9, 12, 14, 16, 19, 21, 24],
};

/** Numbers of the recommended route for a score, in order. */
export function routeNumbers(score: Score): number[] {
  const drop = new Set(EXCLUDED[score]);
  return NUMBERS.map((s) => s.n).filter((n) => !drop.has(n));
}

export function krDz(n: number): { kr: number; dz: number } {
  const s = BY_N.get(n);
  return { kr: s?.kr ?? 0, dz: s?.dz ?? 0 };
}

/** Full per-number weights (КР/ДЗ/Python), used by the plan totals. */
function weights(n: number): { kr: number; dz: number; py: number } {
  const s = BY_N.get(n);
  return { kr: s?.kr ?? 0, dz: s?.dz ?? 0, py: s?.py ?? 0 };
}

export type PlanTotals = { num: number; kr: number; dz: number; py: number };

/** Recommended totals (Номера/КР/ДЗ/Python) for a score, summed over its route. */
export function routeTotals(score: Score): PlanTotals {
  const route = routeNumbers(score);
  return route.reduce<PlanTotals>(
    (acc, n) => {
      const { kr, dz, py } = weights(n);
      return { num: acc.num + 1, kr: acc.kr + kr, dz: acc.dz + dz, py: acc.py + py };
    },
    { num: 0, kr: 0, dz: 0, py: 0 },
  );
}

/** «У тебя»: totals over the checked numbers that are part of the current route. */
export function doneTotals(score: Score, done: Set<number>): PlanTotals {
  const route = new Set(routeNumbers(score));
  const acc: PlanTotals = { num: 0, kr: 0, dz: 0, py: 0 };
  for (const n of done) {
    if (!route.has(n)) continue;
    const w = weights(n);
    acc.num += 1;
    acc.kr += w.kr;
    acc.dz += w.dz;
    acc.py += w.py;
  }
  return acc;
}

/** Soft, non-strict orienters for the «фичи» that are hard to quantify. Grow
 * with the target score. */
export const SOFT: Record<Score, { repeats: string; variants: string }> = {
  '65': { repeats: 'от 6', variants: 'от 3' },
  '75': { repeats: 'от 8', variants: 'от 4' },
  '85': { repeats: 'от 10', variants: 'от 5' },
  '95': { repeats: 'от 12', variants: 'от 6' },
};

/** Preliminary exam date (ЕГЭ, информатика) that the plan hero counts down to.
 * Placeholder until the real schedule lands: 29 June 2027, 10:00 Moscow time. */
export const EXAM_AT = '2027-06-29T10:00:00+03:00';
export const EXAM_LABEL = '29 июня 2027, 10:00';
