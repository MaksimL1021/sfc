/** Course domain model + mock catalogue (placeholder until wired to the API). */

export type CourseStatus = 'open' | 'soon';

/** Geometric dither motif (A–E) rendered on the card — see CourseArt. Stable per
 * course so the same pattern can be reused on the course detail page. */
export type CoursePattern = 'A' | 'B' | 'C' | 'D' | 'E';

/** «Коротко о курсе» / «Как проходит» item — short bold label + human text. */
export interface CourseFact {
  label: string;
  text: string;
}

/**
 * Editorial content for the course detail page (`/courses/[id]`). This is the
 * per-course layer of the SHARED template: every course renders the same blocks,
 * only this data differs. Placeholder on launch; filled with real data later.
 * The template is robust to variation — `hasVideo: false` hides the video block,
 * and the fact / audience / step lists can be any length.
 */
export interface CourseDetail {
  /** Hero подзаголовок (суть), 1–2 строки. Falls back to `course.desc`. */
  lead?: string;
  /** Intro video (преподаватель рассказывает о курсе). `false` → block hidden. */
  hasVideo: boolean;
  /** Подводящий заголовок над видео-кадром. */
  videoTitle: string;
  /** «Коротко о курсе» — важные факты (формат / охват / объём / сроки / оплата). */
  facts: CourseFact[];
  /** «Кому подойдёт» — влитое «Для кого», 1–3 коротких профиля. */
  audience: string[];
  /** «Как проходит обучение» — механика именно этого курса. */
  how: CourseFact[];
}

export interface Course {
  id: string;
  title: string;
  desc: string;
  /** Which procedural pattern (A–E) decorates this course's card and hero. */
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
  /** Course access close date (placeholder), e.g. "20.06.2027". */
  closesAt?: string;
  /** Detail-page content. Falls back to DEFAULT_DETAIL when omitted. */
  detail?: CourseDetail;
}

/** Generic placeholder content used for courses without their own `detail` yet. */
export const DEFAULT_DETAIL: CourseDetail = {
  hasVideo: true,
  videoTitle: 'Посмотри, о чём курс',
  facts: [
    { label: 'Формат', text: 'Онлайн: вебинары и записи — всё на платформе.' },
    { label: 'Что охватывает', text: 'Первая часть, вторая часть и программирование, пробники.' },
    { label: 'Объём', text: 'Все темы ЕГЭ по информатике и практика к ним.' },
    { label: 'Сроки', text: 'Доступ до даты закрытия курса.' },
    { label: 'Оплата', text: 'Помесячно или разом, вручную, без автосписаний.' },
  ],
  audience: [
    'Начинаешь почти с нуля и нужна система.',
    'Знаешь основы — хочешь вытянуть на максимум.',
    'Нужна спокойная подготовка к ЕГЭ без хаоса.',
  ],
  how: [
    { label: 'Занятия', text: 'Вебинары по расписанию, записи остаются у тебя.' },
    { label: 'Практика', text: 'Домашние задания после каждой темы — формата ЕГЭ.' },
    { label: 'Проверка и разбор', text: 'Задания проверяются, ошибки разбираем.' },
    { label: 'Поддержка', text: 'Есть куда задать вопрос: чат с куратором.' },
    { label: 'Ритм', text: 'Регулярный график до самого экзамена.' },
  ],
};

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
    closesAt: '20.06.2027',
    detail: {
      lead: 'Системная подготовка к ЕГЭ по информатике — с нуля до разбора всех заданий.',
      hasVideo: true,
      videoTitle: 'Посмотри, о чём курс',
      facts: [
        { label: 'Формат', text: 'Онлайн: вебинары по расписанию и записи — всё на платформе.' },
        {
          label: 'Что охватывает',
          text: 'Первая часть ЕГЭ, вторая часть и программирование, полноформатные пробники.',
        },
        { label: 'Объём', text: 'Полный учебный год: все темы экзамена и практика к ним.' },
        { label: 'Сроки', text: 'Доступ до 20.06.2027 — весь год подготовки.' },
        { label: 'Оплата', text: 'Помесячно или разом, вручную, без автосписаний.' },
      ],
      audience: [
        'Начинаешь почти с нуля и нужна выстроенная система.',
        'Знаешь основы — хочешь вытянуть результат на максимум.',
        'Нужна спокойная подготовка к ЕГЭ без хаоса и зубрёжки.',
      ],
      how: [
        { label: 'Занятия', text: 'Вебинары по расписанию, записи остаются у тебя навсегда.' },
        { label: 'Практика', text: 'Домашние задания формата ЕГЭ после каждой темы.' },
        {
          label: 'Проверка и разбор',
          text: 'Задания проверяются, типичные ошибки разбираем вместе.',
        },
        { label: 'Поддержка', text: 'Есть куда задать вопрос: чат с куратором по курсу.' },
        { label: 'Ритм', text: 'Регулярный график занятий до самого экзамена.' },
      ],
    },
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
    closesAt: '20.06.2027',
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
    closesAt: '20.06.2027',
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
    closesAt: '20.06.2027',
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
    closesAt: '20.06.2027',
  },
];

/** Resolve a course by id (template entry point for `/courses/[id]`). */
export function getCourse(id: string): Course | undefined {
  return COURSES.find((course) => course.id === id);
}

/** Detail-page content for a course, with the shared placeholder as fallback. */
export function getCourseDetail(course: Course): CourseDetail {
  return course.detail ?? DEFAULT_DETAIL;
}

/**
 * Purchase-zone state — the ONLY thing personalised on the course page (hero /
 * pricing / final CTA switch on it). Expired access folds into 'buy' (no expiry
 * flag in the mock model yet).
 */
export type BuyState = 'buy' | 'owner' | 'soon';

export function buyState(course: Course, owned: boolean): BuyState {
  if (course.status === 'soon') return 'soon';
  return owned ? 'owner' : 'buy';
}

/** Format a ruble amount as "50 000 ₽". */
export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('ru-RU')} ₽`;
}

/** Price as a bare "50 000 ₽ / 6 000 ₽" slash line (full / monthly). */
export function priceSlash(course: Course): string {
  return `${formatPrice(course.priceFull)} / ${formatPrice(course.priceInstallment)}`;
}
