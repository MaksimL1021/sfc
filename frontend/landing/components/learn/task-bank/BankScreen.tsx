'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { bankKey, bankNumbers, getBankPage, type BankPage } from '@/lib/task-bank';
import { useFavorites } from '@/lib/favorites';
import { BankCard } from './BankCard';
import layout from '../favorites/FavoritesScreen.module.css';
import form from '../VariantForm.module.css';
import styles from './BankScreen.module.css';


export function BankScreen({
  courseId,
  query,
}: {
  courseId: string;
  query: { id?: string; number?: string; sort?: string };
}) {
  const [mode, setMode] = useState(query.id ? 'id' : 'number');
  const router = useRouter();
  const { has, toggle } = useFavorites(courseId);
  const [page, setPage] = useState<BankPage | null>(null);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [version, setVersion] = useState<number>();
  const { id, number, sort } = query;
  useEffect(() => {
    if (!id && !number) return;
    let current = true;
    const params = id ? new URLSearchParams({ id }) : new URLSearchParams({ number: number!, sort: sort || 'easy' });
    if (offset && version) {
      params.set('offset', String(offset));
      params.set('version', String(version));
    }
    setBusy(true);
    setFailed(false);
    getBankPage(courseId, params).then((result) => {
      if (current) setPage((old) => ({ ...result, items: offset ? [...(old?.items ?? []), ...result.items] : result.items }));
    }).catch(() => { if (current) setFailed(true); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [courseId, id, number, sort, offset, version, attempt]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) =>
      params.set(
        key,
        key === 'id' ? String(value).trim().replace(/^id_/i, '') : String(value).trim(),
      ),
    );
    router.push(`/learn/${courseId}/task-bank?${params}`, { scroll: false });
  }
  return (
    <main className={`container ${layout.page}`}>
      <h1 className={layout.srOnly}>Банк задач</h1>
      <div className={styles.filters}>
        <div className={layout.tabs} aria-label="Способ поиска">
          {(['number', 'id'] as const).map((key) => (
            <button
              key={key}
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
              className={`${layout.tab} ${mode === key ? layout.tabOn : ''}`}
            >
              {key === 'number' ? 'По номеру' : 'По ID'}
            </button>
          ))}
        </div>
        <form hidden={mode !== 'id'} onSubmit={submit}>
          <label>
            ID задачи
            <input
              key={query.id}
              className={form.input}
              name="id"
              required
              pattern="([Ii][Dd]_)?[0-9]+"
              inputMode="numeric"
              placeholder="ID_31498"
              defaultValue={query.id}
            />
          </label>
          <button className="btn btn-outline btn-sm">Показать задачу</button>
        </form>
        <form hidden={mode !== 'number'} onSubmit={submit}>
          <label>
            Номер ЕГЭ
            <select
              key={query.number}
              className={form.input}
              name="number"
              defaultValue={query.number ?? '1'}
            >
              {bankNumbers.map((n) => (
                <option key={n} value={n}>
                  № {n.replace('-', '–')}
                </option>
              ))}
            </select>
          </label>
          <label>
            Сортировка
            <select
              key={query.sort}
              className={form.input}
              name="sort"
              defaultValue={query.sort ?? 'easy'}
            >
              <option value="easy">Сначала простые</option>
              <option value="hard">Сначала сложные</option>
              <option value="new">Сначала новые</option>
              <option value="old">Сначала старые</option>
            </select>
          </label>
          <button className="btn btn-primary btn-sm">Найти</button>
        </form>
      </div>
      <div className={layout.list} aria-live="polite">
        {page?.items.map((task) => (
          <BankCard
            key={task.sourceId}
            courseId={courseId}
            task={task}
            starred={has(bankKey(task))}
            toggle={() => toggle(bankKey(task))}
          />
        ))}
        {page?.more && !failed && (
          <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => {
            setVersion(page.version);
            setOffset(page.items.length);
          }}>Показать ещё</button>
        )}
        {busy && <p>Загрузка…</p>}
        {failed && <button onClick={() => setAttempt(attempt + 1)}>Не удалось загрузить задачи. Повторить</button>}
        {page && !page.items.length && <p>Задача не найдена.</p>}
      </div>
    </main>
  );
}
