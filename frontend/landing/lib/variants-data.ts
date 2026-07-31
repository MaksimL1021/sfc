/**
 * Данные раздела «Варианты» (флагман «под ключ»). Спека: Confluence «Под ключ ·
 * Раздел „Варианты"». Единственный источник правды и для списка (`VariantsScreen`),
 * и для страницы одного варианта (`VariantScreen`), и для маршрута.
 *
 * Устройство: год → разделы → варианты. Разделы и их порядок задаются данными,
 * поэтому список ничего не знает про категории и авторов.
 *
 * Ключевое правило: сам вариант всегда решается на источнике, у нас его нет.
 * Наше — только видео-разбор, и он снят не для всех: у варианта с `timecodes`
 * страница показывает плеер и таймкоды, у остальных пунктирную рамку вместо
 * плеера (см. `VariantScreen`).
 */

import { SECTIONS_2025_26 } from './variants-2025-26';

export type Timecode = { time: string; label: string };

export type Variant = {
  /** Сегмент маршрута /learn/<курс>/variants/<id> и ключ отметки «решено». */
  id: string;
  name: string;
  /** Куда уводит плашка под видео: там вариант и решают. */
  sourceUrl: string;
  /** Наш разбор. Нет таймкодов — нет и разбора. */
  timecodes?: Timecode[];
};

export type VariantSection = { title: string; items: Variant[] };
export type VariantYear = { year: string; sections: VariantSection[] };

/** Текущий учебный год: наши разборы. Ссылки на источник пока заглушки. */
const YEAR_2026_27: VariantYear = {
  year: '2026/2027',
  sections: [
    {
      title: 'Официальные варианты',
      items: [
        {
          id: 'demo-2027',
          name: 'Демоверсия 2027',
          sourceUrl: 'https://kompege.ru/archive',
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
          sourceUrl: 'https://kompege.ru/archive',
          timecodes: [
            { time: '00:00', label: 'Разбор первой части' },
            { time: '22:10', label: 'Разбор второй части' },
          ],
        },
        {
          id: 'egkr-13-12-26',
          name: 'ЕГКР 13.12.26',
          sourceUrl: 'https://kompege.ru/archive',
          timecodes: [
            { time: '00:00', label: 'Как решать на время' },
            { time: '04:05', label: 'Первая часть' },
            { time: '29:50', label: 'Вторая часть' },
          ],
        },
        {
          id: 'aprobacia-04-03-27',
          name: 'Апробация 04.03.27',
          sourceUrl: 'https://kompege.ru/archive',
          timecodes: [
            { time: '00:00', label: 'Обзор варианта' },
            { time: '12:20', label: 'Сложные задания' },
          ],
        },
        {
          id: 'statgrad-01-10-26',
          name: 'Пробник СтатГрад 01.10.26',
          sourceUrl: 'https://kompege.ru/archive',
          timecodes: [
            { time: '00:00', label: 'Первая часть' },
            { time: '19:40', label: 'Вторая часть' },
          ],
        },
        {
          id: 'osnova-2026',
          name: 'Основная волна 2026',
          sourceUrl: 'https://kompege.ru/archive',
          timecodes: [
            { time: '00:00', label: 'Первая часть' },
            { time: '25:00', label: 'Вторая часть' },
          ],
        },
      ],
    },
    {
      // Разбора у этих нет: страница покажет пунктирную рамку вместо плеера.
      title: 'Варианты от Яндекса',
      items: [
        { id: 'yandex-1', name: 'Тренировочный вариант 1', sourceUrl: 'https://yandex.ru/' },
        { id: 'yandex-2', name: 'Тренировочный вариант 2', sourceUrl: 'https://yandex.ru/' },
        { id: 'yandex-3', name: 'Тренировочный вариант 3', sourceUrl: 'https://yandex.ru/' },
        { id: 'yandex-final', name: 'Итоговый прогон', sourceUrl: 'https://yandex.ru/' },
      ],
    },
  ],
};

/** Прошлый год целиком перенесён из архива kompege (только имена и ссылки). */
const YEAR_2025_26: VariantYear = { year: '2025/2026', sections: SECTIONS_2025_26 };

/** Годы в порядке показа: текущий сверху, прошлые ниже. */
export const VARIANT_YEARS: VariantYear[] = [YEAR_2026_27, YEAR_2025_26];

/**
 * Страница варианта в двух видах. `razbor` — наше видео с таймкодами.
 * `no-razbor` — разбора нет: раскладка та же, но вместо плеера пунктирная рамка,
 * а панель таймкодов пустая. Ссылка на источник есть в обоих случаях.
 */
export type VariantPage =
  | {
      kind: 'razbor';
      id: string;
      name: string;
      timecodes: Timecode[];
      sourceUrl: string;
      sourceLabel: string;
    }
  | { kind: 'no-razbor'; id: string; name: string; sourceUrl: string; sourceLabel: string };

/** Плоский список всех вариантов всех лет: по нему ищем страницу по id. */
const ALL: Variant[] = VARIANT_YEARS.flatMap((y) => y.sections.flatMap((s) => s.items));

export function variantPage(id: string): VariantPage | undefined {
  const v = ALL.find((x) => x.id === id);
  if (!v) return undefined;
  const sourceLabel = sourceLabelFor(v.sourceUrl);
  return v.timecodes
    ? {
        kind: 'razbor',
        id: v.id,
        name: v.name,
        timecodes: v.timecodes,
        sourceUrl: v.sourceUrl,
        sourceLabel,
      }
    : { kind: 'no-razbor', id: v.id, name: v.name, sourceUrl: v.sourceUrl, sourceLabel };
}

/** Надпись на плашке: источник называем по имени, если он нам знаком. */
function sourceLabelFor(url: string): string {
  if (url.includes('kompege.ru')) return 'Решать вариант на КЕГЭ';
  if (url.includes('yandex.')) return 'Решать вариант на Яндексе';
  return 'Решать вариант на источнике';
}
