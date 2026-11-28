'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { bankKey, bankNumbers, getBankPage, type BankPage } from '@/lib/task-bank';
import { useFavorites } from '@/lib/favorites';
import { BankCard } from './BankCard';
import layout from '../favorites/FavoritesScreen.module.css';
import styles from './BankScreen.module.css';


const orders = {
  easy: 'Сначала простые',
  hard: 'Сначала сложные',
  new: 'Сначала новые',
  old: 'Сначала старые',
} as const;

export function BankScreen({ courseId }: { courseId: string }) {
  const query = useSearchParams();
  const id = query.get('id');
  const number = query.get('number');
  const sort = query.get('sort');
  const [chosen, setChosen] = useState(number ?? '');
  const [order, setOrder] = useState(sort && Object.hasOwn(orders, sort) ? sort : 'easy');
  useEffect(() => {
    setChosen(number ?? '');
    setOrder(sort && Object.hasOwn(orders, sort) ? sort : 'easy');
  }, [id, number, sort]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) =>
      params.set(
        key,
        key === 'id' ? String(value).trim().replace(/^id_/i, '') : String(value).trim(),
      ),
    );
    if (params.toString() !== query.toString()) {
      window.history.pushState(null, '', `?${params}`);
    }
  }
  return (
    <main className={`container ${layout.page}`}>
      <h1 className={layout.srOnly}>Банк задач</h1>
      <section className={styles.filters} aria-label="Поиск задач">
        <div className={styles.numberCard}>
          <div className={styles.rail}>
            <div className={layout.tabs} role="group" aria-label="Номер ЕГЭ">
              {bankNumbers.map((n) => (
                <button key={n} type="button" aria-label={`Номер ${n.replace('-', '–')}`}
                  aria-pressed={chosen === n} onClick={() => setChosen(n)}
                  className={`${layout.tab} ${chosen === n ? layout.tabOn : ''}`}>
                  №{n.replace('-', '–')}
                </button>
              ))}
            </div>
          </div>
          <form className={styles.actions} onSubmit={submit}>
            <input type="hidden" name="number" value={chosen} />
            <input type="hidden" name="sort" value={order} />
            <details className={styles.sortMenu}>
              <summary>
                {orders[order as keyof typeof orders]}
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
                  strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 6 3-3 3 3m-6 4 3 3 3-3" />
                </svg>
              </summary>
              <div className={styles.options}>
                {Object.entries(orders).map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={order === key} onClick={(event) => {
                    setOrder(key);
                    const menu = event.currentTarget.closest('details');
                    if (menu) {
                      menu.open = false;
                      menu.querySelector('summary')?.focus();
                    }
                  }}>{label}</button>
                ))}
              </div>
            </details>
            <button className={styles.find} disabled={!chosen}>
              Найти
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
            </button>
          </form>
        </div>
        <form className={styles.idCard} role="search" onSubmit={submit}>
          <input name="id" aria-label="Поиск задачи по ID" placeholder="Поиск задачи по ID"
            required pattern="([Ii][Dd]_)?[0-9]+" inputMode="numeric" key={query.toString()} defaultValue={id ?? ''} />
          <button aria-label="Показать задачу по ID">Показать задачу</button>
        </form>
      </section>
      <BankResults key={query.toString()} courseId={courseId} id={id} number={number} sort={sort} />
    </main>
  );
}

function BankResults({ courseId, id, number, sort }: {
  courseId: string;
  id: string | null;
  number: string | null;
  sort: string | null;
}) {
  const { has, toggle } = useFavorites(courseId);
  const [page, setPage] = useState<BankPage | null>(null);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [version, setVersion] = useState<number>();
  const endOfResults = useRef<HTMLDivElement>(null);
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
  useEffect(() => {
    const marker = endOfResults.current;
    if (!marker || !page?.more || busy || failed) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setVersion(page.version);
        setOffset(page.items.length);
      }
    }, { rootMargin: '0px 0px 1200px' });
    observer.observe(marker);
    return () => observer.disconnect();
  }, [page, busy, failed]);

  return (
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
      {page?.more && <div ref={endOfResults} aria-hidden="true" />}
      {busy && <p>Загрузка…</p>}
      {failed && <button onClick={() => setAttempt(attempt + 1)}>Не удалось загрузить задачи. Повторить</button>}
      {page && !page.items.length && <p>Задача не найдена.</p>}
    </div>
  );
}
