/**
 * Данные экрана «План» флагманского курса («ЕГЭ по информатике под ключ»).
 * Плейсхолдер, пока курс-сервис не отдаёт реальный маршрут. Спека: Confluence
 * «Страница „План"».
 *
 * Модель: маршрут это упорядоченный список БЛОКОВ (карточек номеров, 19-21
 * объединены в один блок). Порядок блоков и число пар «КР+ДЗ» в каждом заданы
 * автором.
 *
 * Шкал в «Плане» ДВЕ, и они независимы:
 *   1. целевой балл (`Score`, ось «Выбери свой балл» в хиро) — им считается
 *      рекомендованный объём маршрута;
 *   2. рубежи набранных баллов (`MarkScore`, разделители внутри маршрута) —
 *      расставлены автором по конкретным номерам и стоят чаще.
 * Границы у них не совпадают (рубеж 85 идёт после №17, а цель 75 заканчивается
 * на №9), поэтому одной шкалой их описать нельзя.
 */

import { courseProfile, type CourseProfile } from './course-profile';
import { PYTHON_COURSE } from './python-course';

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

/** Балл рубежа внутри маршрута (подпись «Набрано N баллов»). */
export type MarkScore = '40' | '64' | '72' | '85' | '93' | '100';

/** Подпись рубежа в маршруте: «Набрано 64 балла». Склонение по последним цифрам
 * (11-14 — исключение, но в нашей шкале их нет; правило общее на будущее). */
export function scoreCaption(score: MarkScore): string {
  const n = Number(score);
  const tail = n % 100;
  const last = n % 10;
  const word =
    tail >= 11 && tail <= 14
      ? 'баллов'
      : last === 1
        ? 'балл'
        : last >= 2 && last <= 4
          ? 'балла'
          : 'баллов';
  return `Набрано ${n} ${word}`;
}

/** Блок маршрута = карточка номера. `id` совпадает с id карточки в numbers-data
 * («10», «19-21» …). `kr`/`dz` — сколько работ каждого типа (по числу пар
 * «КР+ДЗ»); `themes` — названия тем работ по индексу (общие для КР и ДЗ; пусто у
 * номеров с одной работой); `py` — сколько Python-подблоков вплетено под этим
 * номером (см. `PY_SUBBLOCKS` ниже; 0 у номеров без Python-контента). */
export type RouteBlock = { id: string; kr: number; dz: number; py: number; themes: string[] };
/** Отрезок маршрута до очередного рубежа: блоки и балл, которым отрезок закрывается.
 * `score: null` — отрезок без рубежа (маршрут курса, который шкалой баллов не режется,
 * см. `PlanProfile.targetScore`). */
export type RouteTier = { score: MarkScore | null; blocks: RouteBlock[] };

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
    'Линейный проход',
    'Сплиты',
    'Плавающее окно',
    'Метод двух указателей',
    'Регулярные выражения №1',
    'Регулярные выражения №2',
  ],
};

/**
 * Python-подблоки (2-й уровень маршрута), привязанные к номеру: под карточкой этого
 * номера рендерятся полноширинные строки «Python · <название>» с галочкой справа
 * (в отличие от половинчатых КР/ДЗ). Порядок в массиве = порядок прохождения. Курс
 * вплетается по сложности номеров, поэтому нумерация оглавления (X.Y) и порядок вдоль
 * маршрута расходятся намеренно (напр. словари идут последними, после №27). Источник:
 * оглавление курса «Python с нуля». Длинного тире в названиях нет (копирайт сайта:
 * заменено двоеточием). Отметка на строке — не отдельная запись прогресса, а тот же
 * подблок курса «Python с нуля» (`pyCourseId`, namespace `python`): галочка тут и на
 * странице «Python» общая, а сама отметка идёт в готовность и объём наравне с КР/ДЗ
 * (см. `pyCourseId`/`blockChecked` ниже). */
export const PY_SUBBLOCKS: Record<string, string[]> = {
  // 1. Введение + 2. Переменные и ввод-вывод данных
  '10': [
    'Прежде чем начать',
    'Что такое Python',
    'Ввод и вывод данных',
    'Переменные и присваивание',
  ],
  // 3. Базовые типы данных
  '3': [
    'Логический тип: bool',
    'Целые числа: int',
    'Вещественные числа: float',
    'Строки: str',
    'Форматные строки',
    'Определение типа данных',
    'Преобразование типов',
    'Арифметические операции',
  ],
  // 4. Условные и логические операторы
  '18': ['Логические операторы', 'Условный оператор', 'Каскадные и вложенные условные конструкции'],
  // 5. Циклы for и while
  '22': ['Цикл for', 'Цикл while', 'Вложенные циклы'],
  // 6. Коллекции (разнесены: списки/кортежи → множества → словари)
  '1': ['Списки', 'Кортежи'],
  '6': ['Множества'],
  '27': ['Словари'],
  // 7. Функции (разнесены: базовые → рекурсия → лямбды)
  '7': [
    'Функции. Области видимости. Передача параметров в функции',
    'Позиционные и именованные аргументы',
    'Функции высших порядков',
  ],
  '13': ['Рекурсия'],
  '25': ['Лямбда-функции'],
  // 8. Работа с файлами
  '19-21': ['Открытие и чтение файлов'],
  // 9. Работа с библиотеками
  '5': ['Импорт модулей', 'Стандартная библиотека', 'Сторонние библиотеки'],
};

/** Python-подблоки номера в порядке прохождения (пусто, если их нет). */
export function pySubblocks(id: string): string[] {
  return PY_SUBBLOCKS[id] ?? [];
}

/** Блок по id и числу пар «КР+ДЗ» (КР и ДЗ идут парами, поэтому их поровну).
 * `py` — не ручной вес, а фактическое число Python-подблоков этого номера
 * (`PY_SUBBLOCKS`), чтобы объём/готовность считали ровно то, что показано в
 * маршруте. */
function b(id: string, pairs: number): RouteBlock {
  return { id, kr: pairs, dz: pairs, py: pySubblocks(id).length, themes: THEMES[id] ?? [] };
}

/** Финальный порядок прохождения маршрута (сквозной, обеими шкалами не режется). */
const ORDER: RouteBlock[] = [
  b('10', 1),
  b('3', 1),
  b('18', 1),
  b('22', 1),
  b('1', 1),
  b('4', 1),
  b('11', 1),
  b('7', 2),
  b('2', 1),
  b('15', 2),
  b('5', 1),
  b('14', 1),
  b('12', 1),
  b('6', 1),
  b('8', 1),
  b('13', 2),
  b('23', 1),
  b('16', 1),
  b('19-21', 2),
  b('9', 1),
  b('17', 1),
  b('25', 3),
  b('27', 3),
  b('24', 6),
  b('26', 1),
];

/** Рубежи набранных баллов: разделитель ставится ПОСЛЕ блока `after`. Границы
 * заданы автором по конкретным номерам. */
const MARKS: { score: MarkScore; after: string }[] = [
  { score: '40', after: '4' }, // Кодирование и декодирование данных. Условие Фано
  { score: '64', after: '8' }, // Комбинаторика
  { score: '72', after: '16' }, // Вычисление значения рекурсивной функции
  { score: '85', after: '17' }, // Обработка целочисленных данных. Проверка делимости
  { score: '93', after: '27' }, // Анализ данных
  { score: '100', after: '26' }, // Обработка данных с помощью сортировки
];

/** Последний блок маршрута на целевой балл (шкала оси в хиро). Рубежи маршрута
 * тут ни при чём: цель 75+ закрывается на №9, внутри отрезка рубежа 85. */
const SCORE_THROUGH: Record<Score, string> = {
  '65': '16',
  '75': '9',
  '85': '27',
  '95': '26',
};

/* ─────────────────────────── Профиль «Плана» курса ─────────────────────────── */
/**
 * Маршрут выше описан для флагмана («под ключ»): весь год, все номера, Python
 * вплетён по ходу. Остальные курсы идут по тому же контенту, но своим отрезком его,
 * поэтому «План» строится не из глобального `ORDER`, а из состава курса
 * (`courseProfile`): маршрут это те же блоки, отфильтрованные под курс.
 */

/** «План» курса: маршрут + флаги состава (см. `CourseProfile`). Порядок прохождения
 * всегда берётся из общего `ORDER` (он выстроен по сложности автором), а не по
 * возрастанию номера. */
export type PlanProfile = CourseProfile & { blocks: RouteBlock[] };

export function planProfile(courseId: string): PlanProfile {
  const profile = courseProfile(courseId);
  const numbers = profile.numbers;
  if (numbers === null) return { ...profile, blocks: ORDER };
  return {
    ...profile,
    // py: 0 у курса без Python — таких шагов в маршруте нет, значит и в объём они
    // не идут.
    blocks: ORDER.filter((x) => numbers.includes(x.id)).map((x) =>
      profile.python ? x : { ...x, py: 0 },
    ),
  };
}

/** Индекс блока в маршруте курса (-1, если такого нет). */
function blockIndex(blocks: RouteBlock[], blockId: string): number {
  return blocks.findIndex((x) => x.id === blockId);
}

/**
 * Маршрут курса, нарезанный рубежами баллов: каждый отрезок заканчивается своей
 * меткой. Рубеж, чей замыкающий номер в маршрут курса не попал, пропускается — иначе
 * урезанный маршрут получил бы пустые отрезки с подписями. Курс без шкалы баллов
 * (`targetScore: false`) идёт одним отрезком без подписи.
 */
export function routeTiers(profile: PlanProfile): RouteTier[] {
  if (!profile.targetScore) {
    return profile.blocks.length > 0 ? [{ score: null, blocks: profile.blocks }] : [];
  }
  const tiers: RouteTier[] = [];
  let from = 0;
  for (const mark of MARKS) {
    const to = blockIndex(profile.blocks, mark.after);
    if (to < from) continue;
    tiers.push({ score: mark.score, blocks: profile.blocks.slice(from, to + 1) });
    from = to + 1;
  }
  // Хвост после последнего рубежа (у флагмана его нет: маршрут кончается на «100»).
  if (from < profile.blocks.length) {
    tiers.push({ score: null, blocks: profile.blocks.slice(from) });
  }
  return tiers;
}

/** Все блоки маршрута курса по порядку. */
export function allBlocks(profile: PlanProfile): RouteBlock[] {
  return profile.blocks;
}

/** Названия тем КР/ДЗ номера — те же, что в маршруте (для страницы номера). */
export function blockThemes(id: string): string[] {
  return THEMES[id] ?? [];
}

/** Сколько пар КР/ДЗ у номера — как в маршруте (для страницы номера). Контент номера
 * от курса не зависит, поэтому считаем по общему `ORDER`. */
export function blockPairs(id: string): number {
  return ORDER.find((x) => x.id === id)?.kr ?? 1;
}

/** Блоки маршрута на целевой балл: всё до замыкающего блока этой цели включительно.
 * Курс без шкалы баллов рекомендует свой маршрут целиком. */
function blocksUpTo(profile: PlanProfile, score: Score): RouteBlock[] {
  if (!profile.targetScore) return profile.blocks;
  const through = blockIndex(profile.blocks, SCORE_THROUGH[score]);
  return through < 0 ? profile.blocks : profile.blocks.slice(0, through + 1);
}

/** Накопительное число блоков до рубежа включительно (для подсветки «достигнуто»). */
export function tierCount(profile: PlanProfile, score: MarkScore): number {
  const mark = MARKS.find((m) => m.score === score);
  return mark ? blockIndex(profile.blocks, mark.after) + 1 : 0;
}

/** Отмечаемая единица внутри блока: конкретная КР или ДЗ, id вида «17:kr:0». */
export type Face = 'kr' | 'dz';
export function itemId(blockId: string, face: Face, index: number): string {
  return `${blockId}:${face}:${index}`;
}

/** Название → id подблока курса «Python с нуля» (namespace `python`). PY_SUBBLOCKS
 * дублирует названия оттуда дословно (два порядка обхода одного контента — см.
 * комментарий выше), поэтому совпадение названия однозначно даёт канонический id. */
const PY_TITLE_TO_COURSE_ID: Record<string, string> = Object.fromEntries(
  PYTHON_COURSE.flatMap((block) => block.subblocks.map((s) => [s.title, s.id] as const)),
);

/** Канонический id Python-подблока номера в маршруте — id соответствующего подблока
 * курса «Python с нуля» (namespace `python`, напр. «3.5»), НЕ отдельный неймспейс.
 * Значит отметка «пройдено» на «Плане» и на странице «Python» — буквально одна и та
 * же запись прогресса: синхронизировать нечего, источник данных общий. */
export function pyCourseId(blockId: string, index: number): string {
  const title = pySubblocks(blockId)[index];
  const id = title ? PY_TITLE_TO_COURSE_ID[title] : undefined;
  if (!id) {
    throw new Error(`plan-data: нет подблока «Python с нуля» для «${title}» (номер ${blockId})`);
  }
  return id;
}

/** Все отмечаемые единицы блока (КР0..КРn, ДЗ0..ДЗm). */
export function blockItemIds(block: RouteBlock): string[] {
  const ids: string[] = [];
  for (let i = 0; i < block.kr; i += 1) ids.push(itemId(block.id, 'kr', i));
  for (let i = 0; i < block.dz; i += 1) ids.push(itemId(block.id, 'dz', i));
  return ids;
}

/** Номер «выполнен» = отмечены ВСЕ его работы: все КР, все ДЗ (и все NEW — их у
 * номеров пока нет, поэтому условие по NEW выполняется само). Совпадает с подсказкой
 * на «Плане»: «Номер считается выполненным, если пройдены все КР, ДЗ и NEW этого
 * номера» — зелёный кружок в маршруте и +1 к «Номерам» дают ровно это. Пустой блок
 * (без работ) выполненным не считается. */
export function isBlockDone(block: RouteBlock, done: Set<string>): boolean {
  if (block.kr === 0 && block.dz === 0) return false;
  for (let i = 0; i < block.kr; i += 1) {
    if (!done.has(itemId(block.id, 'kr', i))) return false;
  }
  for (let i = 0; i < block.dz; i += 1) {
    if (!done.has(itemId(block.id, 'dz', i))) return false;
  }
  return true;
}

/** Сколько КР/ДЗ/Python блока отмечено. КР/ДЗ — по `done` (namespace `plan`),
 * Python — по `pyDone` (namespace `python`, тот же стор, что и страница «Python»):
 * своя галочка, не зависит от КР и ДЗ. */
export function blockChecked(
  block: RouteBlock,
  done: Set<string>,
  pyDone: Set<string>,
): { kr: number; dz: number; py: number } {
  let kr = 0;
  let dz = 0;
  let py = 0;
  for (let i = 0; i < block.kr; i += 1) if (done.has(itemId(block.id, 'kr', i))) kr += 1;
  for (let i = 0; i < block.dz; i += 1) if (done.has(itemId(block.id, 'dz', i))) dz += 1;
  for (let i = 0; i < block.py; i += 1) if (pyDone.has(pyCourseId(block.id, i))) py += 1;
  return { kr, dz, py };
}

export type PlanTotals = { num: number; kr: number; dz: number; py: number };

/** Объём набора блоков: сами номера и все их работы. */
function sumTotals(blocks: RouteBlock[]): PlanTotals {
  return blocks.reduce<PlanTotals>(
    (acc, x) => ({ num: acc.num + 1, kr: acc.kr + x.kr, dz: acc.dz + x.dz, py: acc.py + x.py }),
    { num: 0, kr: 0, dz: 0, py: 0 },
  );
}

/** Рекомендованный объём на целевой балл: блоки, КР и ДЗ всех тиров до него. */
export function routeTotals(profile: PlanProfile, score: Score): PlanTotals {
  return sumTotals(blocksUpTo(profile, score));
}

/** «У тебя» по произвольному набору блоков: отмеченные КР, ДЗ и Python (каждая
 * категория по своим галочкам), плюс выполненные номера (все КР+ДЗ, вычисляемо).
 * Python независим — не реагирует на КР/ДЗ и на пройденность номера. */
function sumDone(blocks: RouteBlock[], done: Set<string>, pyDone: Set<string>): PlanTotals {
  const acc: PlanTotals = { num: 0, kr: 0, dz: 0, py: 0 };
  for (const block of blocks) {
    if (isBlockDone(block, done)) acc.num += 1;
    const c = blockChecked(block, done, pyDone);
    acc.kr += c.kr;
    acc.dz += c.dz;
    acc.py += c.py; // Python — только по своим галочкам, не через КР/ДЗ/пройденность
  }
  return acc;
}

/** «У тебя» ПО ВСЕМУ курсу: засчитываются все выполненные КР/ДЗ (и Python
 * пройденных номеров), даже вне маршрута на текущий балл. На этом строится
 * готовность — поэтому она может дать больше 100% (сделал больше плана). Считается
 * по маршруту ЭТОГО курса: работа над номерами, которых в курсе нет, его готовность
 * не двигает. */
export function doneTotalsAll(
  profile: PlanProfile,
  done: Set<string>,
  pyDone: Set<string>,
): PlanTotals {
  return sumDone(profile.blocks, done, pyDone);
}

/**
 * Готовность курса в процентах (0..100). Четыре категории (Номера, КР, ДЗ, Python)
 * весят ПОРОВНУ: доля каждой считается отдельно и обрезается сверху единицей, потом
 * доли усредняются. То есть перевыполнение в одной категории не добивает отставание
 * в другой, а общий процент не может превысить 100 (в отличие от прежнего единого
 * отношения «всё сделанное / весь объём», где номер, пройденный сверх плана, гнал
 * счётчик за 100%). Формула автора:
 *
 *   pct = Σ_i  0,25 · min(you_i, rec_i) / rec_i · 100        (i = Номера, КР, ДЗ, Python)
 *
 * Категория без рекомендации (rec = 0, напр. Python в курсе без Python) в среднее не
 * входит и вес не забирает — вес это 1 / (число активных категорий). На флагмане
 * активны все четыре, значит вес ровно 0,25, как на доске.
 *
 * Округляем к ближайшему, а НЕ вверх: метрика ограничена сотней, и ceil показал бы
 * «100%» уже на 99,x %, то есть соврал бы про полностью пройденный курс.
 */
export function readinessPct(you: PlanTotals, rec: PlanTotals): number {
  const categories: [you: number, rec: number][] = [
    [you.num, rec.num],
    [you.kr, rec.kr],
    [you.dz, rec.dz],
    [you.py, rec.py],
  ];
  const active = categories.filter(([, r]) => r > 0);
  if (active.length === 0) return 0;
  const share = active.reduce((acc, [y, r]) => acc + Math.min(y, r) / r, 0) / active.length;
  return Math.round(share * 100);
}

/**
 * База линейки объёма: самый длинный ряд на полном маршруте курса. Ширина засечки
 * считается от неё, а не от максимума текущего балла, поэтому при переключении балла
 * засечки не меняют размер, меняется только их количество.
 */
export function rulerBase(profile: PlanProfile): number {
  const t = sumTotals(profile.blocks);
  return Math.max(t.num, t.kr, t.dz, t.py);
}

/** Предварительная дата ЕГЭ (информатика), к которой считает обратный отсчёт хиро. */
export const EXAM_AT = '2027-06-29T10:00:00+03:00';
export const EXAM_LABEL = '29 июня 2027, 10:00';
