import { apiFetch } from './api';
import { requireAccessToken } from './auth-api';

export type Grid = string[][];
export interface Condition {
  html: string;
  files: { name: string; url: string }[];
}
export interface ExamTask extends Condition {
  id: string;
  number: number;
  rows: number;
  columns: number;
  context?: Condition;
}
export interface Material {
  version: string;
  kim: number;
  title: string;
  tasks: ExamTask[];
}
export interface Score {
  number: number;
  points: number;
  max: number;
  key: string;
}
export interface AttemptSummary {
  id: string;
  started_at: string;
  submitted_at: string | null;
}
export interface Attempt extends AttemptSummary {
  id: string;
  version: number;
  release_id: string;
  current_number: number;
  answers: Record<number, Grid>;
  drafts: Record<number, Grid>;
  result: { primary: number; secondary: number | null; rows: Score[] } | null;
}
export interface FavoriteExamTask extends ExamTask {
  variantId: string;
  title: string;
}

export function examRequest<T>(path: string, method = 'GET', body?: unknown) {
  return apiFetch<T>(path, { token: requireAccessToken(), method, body });
}
export function attemptPath(course: string, slug: string) {
  return `/progress/${encodeURIComponent(course)}/variants/${encodeURIComponent(slug)}/attempts`;
}
export async function openExam(course: string, slug: string, restart = false, selected?: string) {
  const path = attemptPath(course, slug);
  const history = await examRequest<AttemptSummary[]>(path);
  const attempt =
    !restart && history.length
      ? await examRequest<Attempt>(path + '/' + (selected ?? history[0].id))
      : await examRequest<Attempt>(path, 'POST', { request_id: crypto.randomUUID() });
  const query = new URLSearchParams({ course, revision: attempt.release_id });
  const material = await examRequest<Material>(
    `/content/variants/${encodeURIComponent(slug)}/material?${query}`,
  );
  return {
    attempt,
    material,
    history: history.some((old) => old.id === attempt.id) ? history : [attempt, ...history],
  };
}
export const examFavoriteKey = (id: string) => 'variant-task/' + id;
export async function getExamFavorites(course: string, ids: string[]) {
  const batches = [];
  for (let i = 0; i < ids.length; i += 100) {
    batches.push(
      examRequest<FavoriteExamTask[]>(
        '/content/variants/favorite-tasks?course=' + encodeURIComponent(course),
        'POST',
        ids.slice(i, i + 100),
      ),
    );
  }
  return (await Promise.all(batches)).flat();
}
