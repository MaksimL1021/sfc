/** Course domain model + mock catalogue (placeholder until wired to the API). */

export type CourseStatus = 'open' | 'soon';

/** Geometric dither motif (A–E) rendered on the card — see CourseArt. Stable per
 * course so the same pattern can be reused on the course detail page later. */
export type CoursePattern = 'A' | 'B' | 'C' | 'D' | 'E';

export interface Course {
  id: string;
  title: string;
  desc: string;
  /** Which procedural pattern (A–E) decorates this course's card. */
  pattern: CoursePattern;
  /** Full price in rubles. */
  priceFull: number;
  /** Monthly installment price in rubles. */
  priceInstallment: number;
  status: CourseStatus;
  /** Whether the current user owns this course. */
  owned: boolean;
  /** Access expiry for owned courses, e.g. "20.06.2027". */
  accessUntil?: string;
}

export const COURSES: Course[] = [
  {
    id: 'ege-year-2027',
    pattern: 'A',
    title: 'Годовой курс ЕГЭ по информатике 2027',
    desc: 'Подготовка с нуля за учебный год: вся теория, практика и пробники по всем заданиям ЕГЭ.',
    priceFull: 50000,
    priceInstallment: 6000,
    status: 'open',
    owned: false,
  },
  {
    id: 'ege-half-2027',
    pattern: 'B',
    title: 'Полугодовой курс ЕГЭ по информатике 2027',
    desc: 'Ускоренная подготовка за полгода: ключевые темы, разбор заданий и интенсивная практика.',
    priceFull: 33000,
    priceInstallment: 5500,
    status: 'open',
    owned: false,
  },
  {
    id: 'python-basics',
    pattern: 'C',
    title: 'Основы Python',
    desc: 'Программирование с нуля: синтаксис, алгоритмы и задачи — база для второй части ЕГЭ и не только.',
    priceFull: 19000,
    priceInstallment: 3900,
    status: 'open',
    owned: true,
    accessUntil: '20.06.2027',
  },
  {
    id: 'ege-part2-2027',
    pattern: 'D',
    title: 'Курс вторая часть ЕГЭ по информатике 2027',
    desc: 'Только сложные задания второй части: разбор, приёмы и много практики на каждый номер.',
    priceFull: 29000,
    priceInstallment: 4900,
    status: 'open',
    owned: false,
  },
  {
    id: 'ege-intensive-2027',
    pattern: 'E',
    title: 'Интенсив перед ЕГЭ по информатике 2027',
    desc: 'Финальный рывок: повторение всех тем и отработка формата за несколько недель до экзамена.',
    priceFull: 14000,
    priceInstallment: 4500,
    status: 'soon',
    owned: false,
  },
];

/** Format a ruble amount as "50 000 ₽". */
export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('ru-RU')} ₽`;
}
