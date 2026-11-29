import { apiFetch } from './api';
import { getAccessToken } from './auth-api';

export interface BankEntry {
  sourceId: number;
  sourceLabel?: string | null;
  version: number;
  number: string;
  difficulty: number;
  html: string;
  answer: string;
  files: { name: string }[];
}

export interface BankPage {
  version: number;
  more: boolean;
  items: BankEntry[];
}

export const bankKey = (task: BankEntry) => `kompege/${task.sourceId}`;
export const bankNumbers = Array.from({ length: 27 }, (_, i) => i + 1)
  .filter((n) => n !== 20 && n !== 21)
  .map((n) => (n === 19 ? '19-21' : String(n)));

export function bankAvailability(course: string) {
  return apiFetch<{available: boolean}>(`/content/task-bank/availability?course=${encodeURIComponent(course)}`, { token: getAccessToken() });
}

export function getBankPage(course: string, query: URLSearchParams) {
  return apiFetch<BankPage>(`/content/task-bank?course=${encodeURIComponent(course)}&${query}`, {
    token: getAccessToken(),
  });
}

export async function getBankFavorites(course: string, ids: number[]) {
  const rows: BankEntry[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    rows.push(...await apiFetch<BankEntry[]>(`/content/task-bank/favorites?course=${encodeURIComponent(course)}`, {
      token: getAccessToken(), method: 'POST', body: { ids: ids.slice(i, i + 100) },
    }));
  }
  return rows;
}

export function getBankFile(course: string, id: number, slot: number, version?: number) {
  const query = new URLSearchParams({ course });
  if (version) query.set('version', String(version));
  return apiFetch<{ url: string }>(`/content/task-bank/${id}/files/${slot}?${query}`, { token: getAccessToken() });
}
