/**
 * Клиент сервиса `content`: каталог задач по номерам. Картинки заданий приходят
 * коротко-живущими подписанными ссылками (`image_url`) — их отдаёт бэкенд из
 * объектного хранилища, сам сервис байты не проксирует. Правильных ответов в
 * ответе нет (проверка ввода будет серверной).
 */

import { apiFetch } from './api';

export type Face = 'kr' | 'dz' | 'new' | 'repeat';

export interface ContentTask {
  id: string;
  number: string;
  subnumber: number;
  /** Слаг папки-грани из выгрузки (для тематической подгруппировки). */
  gran_slug: string;
  /** Каноническая грань приложения; null — пока не распознана. */
  face: Face | null;
  /** Подписанная ссылка на картинку задания. */
  image_url: string;
  /** Ответ задачи (из имени файла выгрузки); null — пока не известен. */
  answer: string | null;
}

export interface NumberSummary {
  id: string;
  task_count: number;
}

export interface NumberDetail {
  id: string;
  tasks: ContentTask[];
}

export interface FaceBlocks {
  face: Face;
  blocks: string[];
}

export interface NumberSkeleton {
  id: string;
  faces: FaceBlocks[];
}

/** Номера, у которых есть задачи (в порядке ЕГЭ). */
export function getNumbers(token: string): Promise<NumberSummary[]> {
  return apiFetch<NumberSummary[]>('/content/numbers', { token });
}

/** Лёгкий скелет всех номеров (грани → id блоков) для подсчёта готовности. */
export function getSkeleton(token: string): Promise<NumberSkeleton[]> {
  return apiFetch<NumberSkeleton[]>('/content/skeleton', { token });
}

/** Номер с задачами и подписанными ссылками на картинки. */
export function getNumberContent(number: string, token: string): Promise<NumberDetail> {
  return apiFetch<NumberDetail>(`/content/numbers/${encodeURIComponent(number)}`, { token });
}
