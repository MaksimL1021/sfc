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

/** Карточка сетки. `id` — параметр маршрута; 19–21 это одна карточка. */
export type NumberCard = { id: string; label: string };

/** 27 номеров ЕГЭ, 19–21 схлопнуты в одну карточку → 25 карточек, 5×5. */
export const CARDS: NumberCard[] = buildCards();

function buildCards(): NumberCard[] {
  const cards: NumberCard[] = [];
  for (let n = 1; n <= 18; n++) cards.push({ id: String(n), label: `№${n}` });
  cards.push({ id: '19-21', label: '№19–21' });
  for (let n = 22; n <= 27; n++) cards.push({ id: String(n), label: `№${n}` });
  return cards;
}

export function getCard(id: string): NumberCard | undefined {
  return CARDS.find((c) => c.id === id);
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

function makeTasks(prefix: string, count: number, kindAt: (i: number) => TaskKind, rnd: () => number): Task[] {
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

/** Список блоков грани КР/ДЗ/Повторение. Все задачи блока одного типа. */
function makeBlocks(cardId: string, face: 'kr' | 'dz' | 'repeat', kind: TaskKind): Block[] {
  const rnd = seeded(`${cardId}:${face}`);
  const blocks = 2 + Math.floor(rnd() * 3); // 2..4 блока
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

/** Связки NEW: у каждой своё видео; первая задача КР-типа (эталон), остальные ДЗ-типа. */
function makeBundles(cardId: string): Block[] {
  const rnd = seeded(`${cardId}:new`);
  const bundles = 1 + Math.floor(rnd() * 3); // 1..3 связки
  return Array.from({ length: bundles }, (_, b) => {
    const tasks = 2 + Math.floor(rnd() * 4); // 2..5 задач
    const tc = 2 + Math.floor(rnd() * 2);
    return {
      id: `new-${b + 1}`,
      title: `Новый подтип ${b + 1}`,
      timecodes: makeTimecodes(tc, rnd),
      tasks: makeTasks(`${cardId}-new-${b + 1}`, tasks, (i) => (i === 0 ? 'kr' : 'dz'), rnd),
    };
  });
}

export function numberContent(cardId: string): NumberContent | undefined {
  const card = getCard(cardId);
  if (!card) return undefined;
  return {
    card,
    kr: makeBlocks(cardId, 'kr', 'kr'),
    dz: makeBlocks(cardId, 'dz', 'dz'),
    repeat: makeBlocks(cardId, 'repeat', 'dz'),
    bundles: makeBundles(cardId),
  };
}
