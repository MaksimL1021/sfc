/**
 * Mock data for the course-interior «Номера» section (flagship «под ключ»).
 * Spec: Confluence «Под ключ · Раздел „Номера"», «Сетка номеров» и грани
 * КР / ДЗ / Повторение / NEW. Placeholder until the course service exposes real
 * tasks; task BODIES are intentionally stubs (spec keeps «тело задачи» undetailed).
 *
 * Model choices (spec «Открытые вопросы» — placeholders):
 *  - grid unit is a CARD, not an ЕГЭ number: 19–21 collapse into one card → 25
 *    cards, 5 в ряд, 5 рядов.
 *  - block / task counts per грань are deterministic per card (КР/ДЗ не 1:1 с номером).
 *  - carousel shows a position counter; ДЗ judges input against a mock answer.
 */

import { blockPairs, blockThemes } from './plan-data';

export type Face = 'kr' | 'dz' | 'new' | 'repeat';

/** Локальная шапка номера: №… · КР · ДЗ · NEW · Повторение. */
export const FACES: { id: Face; label: string }[] = [
  { id: 'kr', label: 'КР' },
  { id: 'dz', label: 'ДЗ' },
  { id: 'new', label: 'NEW' },
  { id: 'repeat', label: 'Повторение' },
];

/** По умолчанию открыта КР (дальше номер помнит последнюю грань). */
export const DEFAULT_FACE: Face = 'kr';

/** Карточка сетки. `id` — параметр маршрута; 19–21 это одна карточка. `topic` — тема номера. */
export type NumberCard = { id: string; label: string; topic: string };

/** Темы номеров (кодификатор ЕГЭ по информатике). Ключ — id карточки. */
const TOPICS: Record<string, string> = {
  '1': 'Анализ информационных моделей',
  '2': 'Таблицы истинности логических выражений',
  '3': 'Поиск и сортировка в базах данных',
  '4': 'Кодирование и декодирование данных. Условие Фано',
  '5': 'Анализ алгоритмов для исполнителей',
  '6': 'Циклические алгоритмы для Исполнителя',
  '7': 'Кодирование графической и звуковой информации',
  '8': 'Комбинаторика',
  '9': 'Обработка числовой информации',
  '10': 'Поиск слова в текстовом документе',
  '11': 'Вычисление количества информации',
  '12': 'Машина Тьюринга',
  '13': 'IP адреса и маски',
  '14': 'Позиционные системы счисления',
  '15': 'Истинность логического выражения',
  '16': 'Вычисление значения рекурсивной функции',
  '17': 'Обработка целочисленных данных. Проверка делимости',
  '18': 'Динамическое программирование',
  '19-21': 'Теория игр',
  '22': 'Многопоточные вычисления',
  '23': 'Динамическое программирование',
  '24': 'Обработка символьных строк',
  '25': 'Обработка целочисленных данных. Поиск делителей',
  '26': 'Обработка данных с помощью сортировки',
  '27': 'Анализ данных',
};

/** Кол-во повторений (блоков грани «Повторение») по номерам. Ключ — id карточки; 19–21 — общая. */
const REPEAT_COUNTS: Record<string, number> = {
  '1': 1,
  '2': 1,
  '3': 1,
  '4': 2,
  '5': 2,
  '6': 1,
  '7': 2,
  '8': 2,
  '9': 2,
  '10': 1,
  '11': 2,
  '12': 1,
  '13': 2,
  '14': 2,
  '15': 2,
  '16': 2,
  '17': 2,
  '18': 2,
  '19-21': 2,
  '22': 2,
  '23': 2,
  '24': 3,
  '25': 3,
  '26': 3,
  '27': 3,
};

/** Тема номера (кодификатор), как на странице номера. 19–21 — общая карточка. */
export function numberTopic(n: number): string {
  const id = n >= 19 && n <= 21 ? '19-21' : String(n);
  return TOPICS[id] ?? '';
}

/** 27 номеров ЕГЭ, 19–21 схлопнуты в одну карточку → 25 карточек, 5×5. */
export const CARDS: NumberCard[] = buildCards();

function buildCards(): NumberCard[] {
  const cards: NumberCard[] = [];
  const add = (id: string, label: string) => cards.push({ id, label, topic: TOPICS[id] ?? '' });
  for (let n = 1; n <= 18; n++) add(String(n), `№${n}`);
  add('19-21', '№19–21');
  for (let n = 22; n <= 27; n++) add(String(n), `№${n}`);
  return cards;
}

export function getCard(id: string): NumberCard | undefined {
  return CARDS.find((c) => c.id === id);
}

/**
 * Файл с данными к задаче. `label` — подпись на кнопке (null = кнопка без подписи,
 * когда файл один), `suffix` — хвост имени файла, чтобы кириллица не уезжала в URL.
 */
export type NumberFile = { label: string | null; suffix: string };

/**
 * Номера, где к задаче прилагается файл (задания ЕГЭ с приложением).
 * Ключ — id карточки, поэтому 19–21 сюда не попадает: файлов там нет.
 */
const CARDS_WITH_FILES = new Set(['3', '9', '10', '17', '18', '22', '23', '24', '26', '27']);

/** Номера, где файлов несколько. №27 идёт с двумя выборками, А и Б. */
const CARD_FILES: Record<string, NumberFile[]> = {
  '27': [
    { label: 'А', suffix: 'a' },
    { label: 'Б', suffix: 'b' },
  ],
};

/** Файлы номера: пустой массив — кнопок скачивания нет вовсе. */
export function cardFiles(cardId: string): NumberFile[] {
  const many = CARD_FILES[cardId];
  if (many) return many;
  return CARDS_WITH_FILES.has(cardId) ? [{ label: null, suffix: '' }] : [];
}

// ── Контент номера ───────────────────────────────────────────────────────────

/** Тип задачи в карусели: КР-тип (выдаём ответ) или ДЗ-тип (ввод + проверка). */
export type TaskKind = 'kr' | 'dz';

export type Task = {
  id: string;
  label: string;
  kind: TaskKind;
  /** Мок-ответ: у КР показывается в конце решения, у ДЗ по нему судит «Ответить». */
  answer: string;
};

export type Timecode = { label: string; time: string };

/** Блок грани (КР1, ДЗ2…) либо связка NEW — одинаковой формы: одно видео + таймкоды + карусель. */
export type Block = {
  id: string;
  title: string;
  timecodes: Timecode[];
  tasks: Task[];
};

export type NumberContent = {
  card: NumberCard;
  /** КР / ДЗ / Повторение — список блоков. */
  kr: Block[];
  dz: Block[];
  repeat: Block[];
  /** NEW — связки (у каждой своё видео); списка блоков нет. */
  bundles: Block[];
};

/** Детерминированный ГПСЧ из строки (mulberry32 поверх FNV-1a). */
function seeded(str: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h |= 0;
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TIMECODE_LABELS = ['Условие', 'Ключевая идея', 'Разбор', 'Оформление', 'Проверка'];

function makeTasks(
  prefix: string,
  count: number,
  kindAt: (i: number) => TaskKind,
  rnd: () => number,
): Task[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-t${i + 1}`,
    label: `Задача ${i + 1}`,
    kind: kindAt(i),
    answer: String(10 + Math.floor(rnd() * 90)),
  }));
}

function makeTimecodes(count: number, rnd: () => number): Timecode[] {
  let sec = 0;
  return Array.from({ length: count }, (_, i) => {
    sec += 40 + Math.floor(rnd() * 140);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return { label: TIMECODE_LABELS[i % TIMECODE_LABELS.length], time: `${mm}:${ss}` };
  });
}

/** Список блоков грани КР/ДЗ/Повторение. Все задачи блока одного типа.
 *  count задаётся снаружи: для КР/ДЗ = число пар из маршрута, для Повторения — рандом. */
function makeBlocks(
  cardId: string,
  face: 'kr' | 'dz' | 'repeat',
  kind: TaskKind,
  count: number,
): Block[] {
  const rnd = seeded(`${cardId}:${face}`);
  const blocks = Math.max(1, count);
  const prefix = face === 'kr' ? 'КР' : face === 'dz' ? 'ДЗ' : 'Повт';
  return Array.from({ length: blocks }, (_, b) => {
    const tasks = 3 + Math.floor(rnd() * 4); // 3..6 задач
    const tc = 3 + Math.floor(rnd() * 2); // 3..4 таймкода
    return {
      id: `${face}-${b + 1}`,
      title: `${prefix}${b + 1}`,
      timecodes: makeTimecodes(tc, rnd),
      tasks: makeTasks(`${cardId}-${face}-${b + 1}`, tasks, () => kind, rnd),
    };
  });
}

export function numberContent(cardId: string): NumberContent | undefined {
  const card = getCard(cardId);
  if (!card) return undefined;
  // КР и ДЗ — по числу пар из маршрута (совпадает со страницей маршрута).
  const pairs = blockPairs(cardId);
  const repeatCount = REPEAT_COUNTS[cardId] ?? 1; // фикс. кол-во повторений по номеру
  return {
    card,
    kr: makeBlocks(cardId, 'kr', 'kr', pairs),
    dz: makeBlocks(cardId, 'dz', 'dz', pairs),
    repeat: makeBlocks(cardId, 'repeat', 'dz', repeatCount),
    // NEW пуст у всех номеров: новые типы задач добавляем в течение года.
    // Пустую грань UI показывает плашкой-заглушкой (не «Пока нет работ»).
    bundles: [],
  };
}

// ── Прогресс + контракт «темы» (журнальная страница «Номера») ─────────────────

export type WorkStatus = 'not_started' | 'in_progress' | 'done';

/** Работа = блок грани (КР1, ДЗ1…) с прогрессом ученика. */
export type Work = {
  id: string;
  badge: string;
  /** Название темы работы: для КР/ДЗ — из маршрута (plan-data THEMES), иначе тема номера. */
  name: string;
  title: string;
  solved: number;
  total: number;
  status: WorkStatus;
  /** id первой нерешённой задачи (для «Продолжить»); null если работа завершена. */
  nextTaskId: string | null;
};

export type TopicSection = { key: Face; label: string; count: number };

/** Тема номера: шапка (номер + название + прогресс), навигация по граням, работы активной грани. */
export type Topic = {
  number: string;
  title: string;
  solved: number;
  total: number;
  sections: TopicSection[];
  works: Work[];
};

/** Короткая метка грани в левой навигации. */
const NAV_LABEL: Record<Face, string> = {
  kr: 'КР',
  dz: 'ДЗ',
  new: 'НОВЫЕ',
  repeat: 'Повторение',
};

/** Полное имя работы в строке (бейдж различает КР1/КР2). Наружу нужно «Избранному»:
 *  в пути карточки грань пишется полным словом («Классная работа»), а не меткой «КР». */
export const WORK_TITLE: Record<Face, string> = {
  kr: 'Классная работа',
  dz: 'Домашнее задание',
  new: 'Новый тип',
  repeat: 'Повторение',
};

/** Название работы. Для КР/ДЗ: реальная тема из маршрута (plan-data THEMES), i-я
 *  работа = i-я тема. Если тем нет (в номере одна КР и одна ДЗ) — не выдумываем
 *  название, оставляем просто «Классная работа» / «Домашнее задание». Повторение и
 *  NEW тем не имеют → порядковый заголовок, если работ несколько. */
function workName(cardId: string, section: Face, i: number, count: number): string {
  if (section === 'kr' || section === 'dz') {
    return blockThemes(cardId)[i] ?? WORK_TITLE[section];
  }
  return count > 1 ? `${WORK_TITLE[section]} ${i + 1}` : WORK_TITLE[section];
}

/** Название работы по её блоку — то же, что на странице номера: тема из маршрута,
 *  а если тем у номера нет, родовое «Классная работа». Нужно «Избранному»: в блоке
 *  разбора `title` это порядковый бейдж («КР1»), названием работы он не является. */
export function workNameOf(cardId: string, face: Face, blockId: string): string | undefined {
  const content = numberContent(cardId);
  if (!content) return undefined;
  const blocks = blocksOf(content, face);
  const i = blocks.findIndex((b) => b.id === blockId);
  return i < 0 ? undefined : workName(cardId, face, i, blocks.length);
}

/** Заголовок секции работ справа. */
export const SECTION_HEADING: Record<Face, string> = {
  kr: 'Классные работы',
  dz: 'Домашние задания',
  new: 'Новые типы',
  repeat: 'Повторение',
};

function blocksOf(content: NumberContent, section: Face): Block[] {
  return section === 'new' ? content.bundles : content[section];
}

/**
 * Работы грани с детерминированным «курсором» прогресса: работы до курсора пройдены,
 * работа на курсоре в процессе, после — не начаты. Так на грани ровно одна активная
 * работа (одно зелёное пятно). Mock, пока нет реального прогресса от бэка.
 */
function sectionWorks(cardId: string, section: Face, blocks: Block[]): Work[] {
  const n = blocks.length;
  const cursor = Math.floor(seeded(`${cardId}:${section}:cursor`)() * (n + 1)); // 0..n
  return blocks.map((b, i) => {
    const total = b.tasks.length;
    let solved: number;
    let status: WorkStatus;
    if (i < cursor) {
      solved = total;
      status = 'done';
    } else if (i === cursor && total > 0) {
      const p = seeded(`${cardId}:${section}:${b.id}:p`)();
      solved = Math.min(total - 1, 1 + Math.floor(p * Math.max(1, total - 1)));
      status = 'in_progress';
    } else {
      solved = 0;
      status = 'not_started';
    }
    const nextTaskId = status === 'done' ? null : (b.tasks[solved]?.id ?? b.tasks[0]?.id ?? null);
    return {
      id: b.id,
      badge: section === 'new' ? `NEW${i + 1}` : b.title,
      name: workName(cardId, section, i, n),
      title: WORK_TITLE[section],
      solved,
      total,
      status,
      nextTaskId,
    };
  });
}

/** Сборка «темы» под активную грань: общий прогресс по всем граням + работы активной. */
export function buildTopic(cardId: string, section: Face): Topic | undefined {
  const content = numberContent(cardId);
  if (!content) return undefined;

  const sections: TopicSection[] = FACES.map((f) => ({
    key: f.id,
    label: NAV_LABEL[f.id],
    count: blocksOf(content, f.id).length,
  }));

  let solved = 0;
  let total = 0;
  for (const f of FACES) {
    for (const w of sectionWorks(cardId, f.id, blocksOf(content, f.id))) {
      solved += w.solved;
      total += w.total;
    }
  }

  const works = sectionWorks(cardId, section, blocksOf(content, section));

  return { number: content.card.label, title: content.card.topic, solved, total, sections, works };
}

/** Процент с защитой от деления на ноль. */
export function progressPct(solved: number, total: number): number {
  return total > 0 ? Math.round((solved / total) * 100) : 0;
}

// ── Статистика по граням для карточки сетки «Номера» ──────────────────────────

/** Короткая метка грани в карточке сетки: КР · ДЗ · Повт · NEW. */
const GRID_FACE_SHORT: Record<Face, string> = {
  kr: 'КР',
  dz: 'ДЗ',
  new: 'NEW',
  repeat: 'Повт',
};

/** Порядок граней в статистике карточки: КР, ДЗ, Повт, NEW. */
const GRID_FACE_ORDER: Face[] = ['kr', 'dz', 'repeat', 'new'];

/** Грань в компактной статистике карточки: короткая метка + работы solved/total по грани. */
export type CardFaceStat = { key: Face; short: string; solved: number; total: number };

/**
 * Статистика по граням для карточки сетки «Номера»: по каждой грани сколько работ
 * завершено из всех (КР1, КР2… это 1..4 работы на грань, у NEW 1..3 связки) — так
 * счётчик всегда однозначный (не больше 9). Тот же mock-прогресс, что и на «теме»
 * номера (sectionWorks): работа считается сделанной при status === 'done'.
 */
export function cardFaceStats(cardId: string): CardFaceStat[] {
  const content = numberContent(cardId);
  if (!content) return [];
  return GRID_FACE_ORDER.map((f) => {
    const works = sectionWorks(cardId, f, blocksOf(content, f));
    return {
      key: f,
      short: GRID_FACE_SHORT[f],
      solved: works.filter((w) => w.status === 'done').length,
      total: works.length,
    };
  });
}

// ── Табличное представление номера (референс ШАД: семестр × направления) ───────

/** Заголовок колонки-грани в таблице. */
const COLUMN_HEADER: Record<Face, string> = {
  kr: 'Классная работа',
  dz: 'Домашнее задание',
  new: 'NEW',
  repeat: 'Повторение',
};

/** Порядок колонок в таблице: Классная работа · Домашнее задание · NEW · Повторение. */
const COLUMN_ORDER: Face[] = ['kr', 'dz', 'repeat', 'new'];

export type TopicColumn = { key: Face; heading: string; works: Work[] };

export type TopicTable = {
  /** Номер для отображения в левой ячейке («1», «19–21»). */
  numberDisplay: string;
  title: string;
  columns: TopicColumn[];
};

/** Таблица номера: левая ячейка = номер, 4 колонки-грани со списком работ. */
export function buildTopicTable(cardId: string): TopicTable | undefined {
  const content = numberContent(cardId);
  if (!content) return undefined;
  const columns: TopicColumn[] = COLUMN_ORDER.map((f) => ({
    key: f,
    heading: COLUMN_HEADER[f],
    works: sectionWorks(cardId, f, blocksOf(content, f)),
  }));
  return {
    numberDisplay: content.card.label.replace('№', ''),
    title: content.card.topic,
    columns,
  };
}
