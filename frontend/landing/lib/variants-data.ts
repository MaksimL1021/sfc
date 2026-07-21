/**
 * Mock data + helpers for the course-interior «Варианты» section (flagship «под
 * ключ»). Spec: Confluence «Под ключ · Раздел „Варианты"». No tabs: the screen
 * stacks three fixed sections on one page in order официальные · Яндекс ·
 * авторские. Only the current school year is shown (no archive). Key rule: a
 * tile «проваливается внутрь» to our own variant page ONLY for the official
 * ones (they carry our video разбор); Яндекс and авторские are plain outbound
 * links straight to the variant. Every variant carries a stable `id` so the
 * manual «решено» tick (see use-solved-variants) can key off it. External URLs
 * are placeholders until real links land.
 */

/** Показываем только текущий учебный год, архива прошлых лет нет. */
export const SCHOOL_YEAR = '2026/2027';

export type Timecode = { time: string; label: string };

/** Реальный вариант: проваливается на нашу страницу с видео-разбором. */
export type RealVariant = {
  /** параметр маршрута /variants/[variantId] */
  id: string;
  name: string;
  timecodes: Timecode[];
  /** ссылка наружу на сам вариант (под видео, там ученик его и решает) */
  sourceUrl: string;
};

/** Внешний вариант: карточка сразу уводит на сторонний источник, провала нет.
 *  `id` стабильный, чтобы по нему хранить отметку «решено». */
export type ExternalVariant = { id: string; name: string; url: string };

/** Во вкладке «Авторские» карточки сгруппированы по авторам. */
export type AuthorGroup = { author: string; variants: ExternalVariant[] };

export const REAL_VARIANTS: RealVariant[] = [
  {
    id: 'demo-2027',
    name: 'Демоверсия 2027',
    sourceUrl: 'https://example.com/variants/demo-2027',
    timecodes: [
      { time: '00:00', label: 'Вступление и структура варианта' },
      { time: '02:40', label: 'Задания 1 по 8' },
      { time: '18:15', label: 'Задания 9 по 17' },
      { time: '41:30', label: 'Вторая часть, 24 по 27' },
    ],
  },
  {
    id: 'dosrok-2026',
    name: 'Досрочная волна 2026',
    sourceUrl: 'https://example.com/variants/dosrok-2026',
    timecodes: [
      { time: '00:00', label: 'Разбор первой части' },
      { time: '22:10', label: 'Разбор второй части' },
    ],
  },
  {
    id: 'egkr-13-12-26',
    name: 'ЕГКР 13.12.26',
    sourceUrl: 'https://example.com/variants/egkr-13-12-26',
    timecodes: [
      { time: '00:00', label: 'Как решать на время' },
      { time: '04:05', label: 'Первая часть' },
      { time: '29:50', label: 'Вторая часть' },
    ],
  },
  {
    id: 'aprobacia-04-03-27',
    name: 'Апробация 04.03.27',
    sourceUrl: 'https://example.com/variants/aprobacia-04-03-27',
    timecodes: [
      { time: '00:00', label: 'Обзор варианта' },
      { time: '12:20', label: 'Сложные задания' },
    ],
  },
  {
    id: 'statgrad-01-10-26',
    name: 'Пробник СтатГрад 01.10.26',
    sourceUrl: 'https://example.com/variants/statgrad-01-10-26',
    timecodes: [
      { time: '00:00', label: 'Первая часть' },
      { time: '19:40', label: 'Вторая часть' },
    ],
  },
  {
    id: 'osnova-2026',
    name: 'Основная волна 2026',
    sourceUrl: 'https://example.com/variants/osnova-2026',
    timecodes: [
      { time: '00:00', label: 'Первая часть' },
      { time: '25:00', label: 'Вторая часть' },
    ],
  },
];

export const AUTHOR_GROUPS: AuthorGroup[] = [
  {
    author: 'В. Лашин и К. Иглина',
    variants: [
      { id: 'lashin-1', name: 'Вариант 1', url: 'https://example.com/author/lashin/1' },
      { id: 'lashin-2', name: 'Вариант 2', url: 'https://example.com/author/lashin/2' },
      { id: 'lashin-3', name: 'Вариант 3', url: 'https://example.com/author/lashin/3' },
    ],
  },
  {
    author: 'А. Кабанов',
    variants: [
      { id: 'kabanov-1', name: 'Сборник, часть 1', url: 'https://example.com/author/kabanov/1' },
      { id: 'kabanov-2', name: 'Сборник, часть 2', url: 'https://example.com/author/kabanov/2' },
    ],
  },
];

export const YANDEX_VARIANTS: ExternalVariant[] = [
  { id: 'yandex-1', name: 'Тренировочный вариант 1', url: 'https://example.com/yandex/1' },
  { id: 'yandex-2', name: 'Тренировочный вариант 2', url: 'https://example.com/yandex/2' },
  { id: 'yandex-3', name: 'Тренировочный вариант 3', url: 'https://example.com/yandex/3' },
  { id: 'yandex-final', name: 'Итоговый прогон', url: 'https://example.com/yandex/final' },
];

export function realVariant(id: string): RealVariant | undefined {
  return REAL_VARIANTS.find((v) => v.id === id);
}
