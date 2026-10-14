/**
 * Путь до работы и до задачи: «№19–21 Теория игр / Классная работа / Одна куча / Задача 3».
 *
 * Правило одно на всё приложение, поэтому и модуль один: путь показывается и в
 * «Избранном» над задачей, и на самой задаче внутри работы, и разъехаться эти два
 * места не должны.
 *
 * Номер всегда идёт вместе со своей темой, а название работы добавляется только
 * там, где без него работы не различить: если в грани работа одна, её название в
 * пути лишнее (на карточке оно всё равно видно). Классные и домашние считаются
 * независимо: в одном номере у КР путь может быть длинным, а у ДЗ коротким.
 *
 * У повторений своего названия нет: вид работы и есть «Повторение N».
 */

import type { Face } from './content-api';
import type { NumberBlock } from './number-content';
import { getCard } from './numbers-data';

const FACE_LABEL: Record<Face, string> = {
  kr: 'Классная работа',
  dz: 'Домашнее задание',
  // «Повторение» сюда не попадает: у него вид работы несёт номер («Повторение 2»),
  // и он берётся из подписи самой работы.
  repeat: 'Повторение',
  new: 'New',
};

/** «№19–21 Теория игр». Без темы (номера нет в кодификаторе) — просто «№19–21». */
function numberLabel(number: string): string {
  const card = getCard(number);
  if (!card) return `№${number}`;
  return card.topic ? `${card.label} ${card.topic}` : card.label;
}

/** Части пути до работы, от номера к работе. */
export function workSegments(number: string, face: Face, block: NumberBlock): string[] {
  const head = numberLabel(number);
  // У повторения вид работы и есть его подпись: «Повторение 2».
  if (face === 'repeat') return [head, block.defaultTitle];
  // У ньюшки название есть всегда, иначе её не отличить от соседних.
  if (face === 'new' || block.several) return [head, FACE_LABEL[face], block.title];
  return [head, FACE_LABEL[face]];
}

/** «№1 Анализ информационных моделей / Классная работа». */
export function workPath(number: string, face: Face, block: NumberBlock): string {
  return workSegments(number, face, block).join(' / ');
}

/** То же плюс «/ Задача N». `index` нулевой, как в степпере разбора. */
export function taskPath(number: string, face: Face, block: NumberBlock, index: number): string {
  return [...workSegments(number, face, block), `Задача ${index + 1}`].join(' / ');
}
