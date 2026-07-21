/**
 * Данные экрана «План» флагманского курса («ЕГЭ по информатике под ключ»).
 * Плейсхолдер, пока курс-сервис не отдаёт реальный маршрут. Спека: Confluence
 * «Страница „План"».
 *
 * Модель: маршрут это упорядоченный список БЛОКОВ (карточек номеров, 19-21
 * объединены в один блок). Порядок блоков и число пар «КР+ДЗ» в каждом заданы
 * автором. Блоки сгруппированы в тиры целевого балла (65/75/85/95); границы
 * тиров расставлены по нарастанию сложности (предварительно, уточняются).
 */

export type Score = '65' | '75' | '85' | '95';

/** Переключатель целевого балла, по возрастанию. */
export const SCORES: { value: Score; label: string }[] = [
  { value: '65', label: '65+' },
  { value: '75', label: '75+' },
  { value: '85', label: '85+' },
  { value: '95', label: '95+' },
];

/** Первый заход открывается на 95+ (максимально полный маршрут). */
export const DEFAULT_SCORE: Score = '95';

/** Блок маршрута = карточка номера. `id` совпадает с id карточки в numbers-data
 * («10», «19-21» …). `kr`/`dz` — сколько работ каждого типа (по числу пар
 * «КР+ДЗ»); `themes` — названия тем работ по индексу (общие для КР и ДЗ; пусто у
 * номеров с одной работой); `py` — задачи на Python (плейсхолдер). */
export type RouteBlock = { id: string; kr: number; dz: number; py: number; themes: string[] };
export type RouteTier = { score: Score; blocks: RouteBlock[] };

/** Python-вес по блоку (плейсхолдер из прежней модели); для 19-21 — сумма 19+20+21. */
const PY: Record<string, number> = {
  '1': 0, '2': 0, '3': 1, '4': 1, '5': 1, '6': 1, '7': 0, '8': 1, '9': 1, '10': 1,
  '11': 1, '12': 0, '13': 1, '14': 0, '15': 1, '16': 1, '17': 2, '18': 2, '19-21': 4,
  '22': 2, '23': 2, '24': 2, '25': 2, '26': 2, '27': 3,
};

/** Названия тем работ у номеров с несколькими КР/ДЗ (плейсхолдеры, общие для КР и
 * ДЗ по индексу). Номера с одной работой имён не имеют — подпись «Классная/Домашняя
 * работа». Длина массива = числу пар. */
const THEMES: Record<string, string[]> = {
  '7': ['Кодирование изображений', 'Кодирование звука'],
  '13': ['Аналитические задачи', 'Задачи на перебор'],
  '15': ['Аналитические задачи', 'Задачи на перебор'],
  '19-21': ['Одна куча', 'Две кучи'],
  '25': ['Поиск чисел по маске', 'Анализ делителей', 'Анализ простых делителей'],
  '27': ['Базовые задачи', 'Задачи с усложнёнными условиями', 'Задачи с тремя параметрами'],
  '24': [
    'Линейный проход', 'Сплиты', 'Плавающее окно',
    'Метод двух указателей', 'Регулярные выражения №1', 'Регулярные выражения №2',
  ],
};

/** Блок по id и числу пар «КР+ДЗ» (КР и ДЗ идут парами, поэтому их поровну). */
function b(id: string, pairs: number): RouteBlock {
  return { id, kr: pairs, dz: pairs, py: PY[id] ?? 0, themes: THEMES[id] ?? [] };
}

/** Финальный порядок маршрута, сгруппированный в тиры целевого балла. */
export const ROUTE: RouteTier[] = [
  {
    score: '65',
    blocks: [
      b('10', 1), b('3', 1), b('18', 1), b('22', 1), b('1', 1),
      b('4', 1), b('11', 1), b('7', 2), b('2', 1), b('15', 2),
      b('5', 1), b('14', 1), b('12', 1), b('6', 1), b('8', 1),
      b('13', 2), b('23', 1), b('16', 1),
    ],
  },
  {
    score: '75',
    blocks: [b('19-21', 2), b('9', 1)],
  },
  {
    score: '85',
    blocks: [b('17', 1), b('25', 3), b('27', 3)],
  },
  {
    score: '95',
    blocks: [b('24', 6), b('26', 1)],
  },
];

export function routeTiers(): RouteTier[] {
  return ROUTE;
}

/** Все блоки маршрута по порядку. */
export function allBlocks(): RouteBlock[] {
  return ROUTE.flatMap((t) => t.blocks);
}

/** Названия тем КР/ДЗ номера — те же, что в маршруте (для страницы номера). */
export function blockThemes(id: string): string[] {
  return THEMES[id] ?? [];
}

/** Сколько пар КР/ДЗ у номера — как в маршруте (для страницы номера). */
export function blockPairs(id: string): number {
  return allBlocks().find((x) => x.id === id)?.kr ?? 1;
}

/** Индекс балла в шкале (65 < 75 < 85 < 95). */
function scoreRank(score: Score): number {
  return SCORES.findIndex((o) => o.value === score);
}

/** Блоки маршрута на целевой балл: все тиры до выбранного включительно. */
function blocksUpTo(score: Score): RouteBlock[] {
  const rank = scoreRank(score);
  return ROUTE.filter((t) => scoreRank(t.score) <= rank).flatMap((t) => t.blocks);
}

/** Накопительное число блоков через тир данного балла (для подсветки «достигнуто»). */
export function tierCount(score: Score): number {
  return blocksUpTo(score).length;
}

/** Отмечаемая единица внутри блока: конкретная КР, ДЗ или задача на Python.
 * id вида «17:kr:0». Python отмечается своими галочками, независимо от КР/ДЗ. */
export type Face = 'kr' | 'dz' | 'py';
export function itemId(blockId: string, face: Face, index: number): string {
  return `${blockId}:${face}:${index}`;
}

/** Все отмечаемые единицы блока (КР0..КРn, ДЗ0..ДЗm). */
export function blockItemIds(block: RouteBlock): string[] {
  const ids: string[] = [];
  for (let i = 0; i < block.kr; i += 1) ids.push(itemId(block.id, 'kr', i));
  for (let i = 0; i < block.dz; i += 1) ids.push(itemId(block.id, 'dz', i));
  return ids;
}

/** Номер «засчитан» = отмечена ХОТЯ БЫ ОДНА его КР (не обязательно все работы).
 * По требованию автора: одна галочка КР на номере → номер сразу зачтён (зелёный
 * кружок в маршруте, +1 к «Номерам», Python номера идёт в готовность). */
export function isBlockDone(block: RouteBlock, done: Set<string>): boolean {
  for (let i = 0; i < block.kr; i += 1) {
    if (done.has(itemId(block.id, 'kr', i))) return true;
  }
  return false;
}

/** Сколько КР/ДЗ/Python блока отмечено. Каждая категория считается по своим
 * галочкам — Python не зависит от КР и ДЗ. */
export function blockChecked(
  block: RouteBlock,
  done: Set<string>,
): { kr: number; dz: number; py: number } {
  let kr = 0;
  let dz = 0;
  let py = 0;
  for (let i = 0; i < block.kr; i += 1) if (done.has(itemId(block.id, 'kr', i))) kr += 1;
  for (let i = 0; i < block.dz; i += 1) if (done.has(itemId(block.id, 'dz', i))) dz += 1;
  for (let i = 0; i < block.py; i += 1) if (done.has(itemId(block.id, 'py', i))) py += 1;
  return { kr, dz, py };
}

export type PlanTotals = { num: number; kr: number; dz: number; py: number };

/** Рекомендованный объём на целевой балл: блоки, КР и ДЗ всех тиров до него. */
export function routeTotals(score: Score): PlanTotals {
  return blocksUpTo(score).reduce<PlanTotals>(
    (acc, x) => ({ num: acc.num + 1, kr: acc.kr + x.kr, dz: acc.dz + x.dz, py: acc.py + x.py }),
    { num: 0, kr: 0, dz: 0, py: 0 },
  );
}

/** «У тебя» по произвольному набору блоков: отмеченные КР, ДЗ и Python (каждая
 * категория по своим галочкам), плюс засчитанные номера (≥1 КР, вычисляемо).
 * Python независим — не реагирует на КР/ДЗ и на пройденность номера. */
function sumDone(blocks: RouteBlock[], done: Set<string>): PlanTotals {
  const acc: PlanTotals = { num: 0, kr: 0, dz: 0, py: 0 };
  for (const block of blocks) {
    if (isBlockDone(block, done)) acc.num += 1;
    const c = blockChecked(block, done);
    acc.kr += c.kr;
    acc.dz += c.dz;
    acc.py += c.py; // Python — только по своим галочкам, не через КР/ДЗ/пройденность
  }
  return acc;
}

/** «У тебя» в рамках маршрута на целевой балл (для построчного сравнения с планом). */
export function doneTotals(score: Score, done: Set<string>): PlanTotals {
  return sumDone(blocksUpTo(score), done);
}

/** «У тебя» ПО ВСЕМУ курсу: засчитываются все выполненные КР/ДЗ (и Python
 * пройденных номеров), даже вне маршрута на текущий балл. На этом строится
 * готовность — поэтому она может дать больше 100% (сделал больше плана). */
export function doneTotalsAll(done: Set<string>): PlanTotals {
  return sumDone(allBlocks(), done);
}

/** Предварительная дата ЕГЭ (информатика), к которой считает обратный отсчёт хиро. */
export const EXAM_AT = '2027-06-29T10:00:00+03:00';
export const EXAM_LABEL = '29 июня 2027, 10:00';
