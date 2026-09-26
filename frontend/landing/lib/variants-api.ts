/**
 * Клиент витрины «Варианты» (сервис `content`). Раньше варианты лежали в коде
 * фронта (`lib/variants-2025-26.ts`), теперь их правит админка, поэтому данные
 * приезжают с бэкенда.
 *
 * Чтение — как у остального контента, по активному доступу к курсу; запись
 * редактору, удаление админу.
 */

import { apiFetch } from './api';

export interface Timecode {
  time: string;
  label: string;
}

export interface VariantRow {
  /** Сегмент маршрута /learn/<курс>/variants/<id> и ключ отметки «решено». */
  id: string;
  year: string;
  section: string;
  name: string;
  source_url: string;
  /** Пустой массив — разбора нет, страница покажет пунктирную рамку. */
  timecodes: Timecode[];
  position: number;
}

/** Черновик варианта из формы админки. */
export interface VariantDraft {
  id: string;
  year: string;
  section: string;
  name: string;
  source_url: string;
  timecodes: Timecode[];
}

/** Вся витрина: свежий год сверху, внутри года порядок задаёт бэкенд. */
export function getVariants(course: string, token: string): Promise<VariantRow[]> {
  return apiFetch<VariantRow[]>(`/content/variants?course=${encodeURIComponent(course)}`, {
    token,
  });
}

/** Добавить вариант (редактор). */
export function createVariant(draft: VariantDraft, token: string): Promise<VariantRow> {
  return apiFetch<VariantRow>('/content/variants', { method: 'POST', body: draft, token });
}

/** Переписать вариант (редактор). id не меняется. */
export function updateVariant(
  id: string,
  draft: Omit<VariantDraft, 'id'>,
  token: string,
): Promise<VariantRow> {
  return apiFetch<VariantRow>(`/content/variants/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: draft,
    token,
  });
}

/** Убрать вариант из витрины (админ). */
export function deleteVariant(id: string, token: string): Promise<void> {
  return apiFetch<void>(`/content/variants/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
