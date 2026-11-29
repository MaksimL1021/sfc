'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api';
import { useFavorites } from '@/lib/favorites';
import {
  attemptPath,
  examFavoriteKey,
  examRequest,
  openExam,
  type Attempt,
  type Grid,
  type Material,
} from '@/lib/variant-exam';
import type { VariantRow } from '@/lib/variants-api';
import { Stepper, WorkTaskCard } from '../numbers/WorkTaskCard';
import n from '../numbers/NumberScreen.module.css';
import { ExamAnswer } from './ExamAnswer';
import { ExamCondition } from './ExamCondition';
import s from './Exam.module.css';

const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : 'Не удалось сохранить изменения';
const filled = (grid?: Grid) => !!grid?.some((row) => row.some((value) => value.trim()));
const asText = (grid?: Grid) => grid?.map((row) => row.join(' ')).join('\n') || '—';

export function ExamWorkspace({ course, variant }: { course: string; variant: VariantRow }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof openExam>> | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<string>();
  useEffect(() => {
    let active = true;
    setError('');
    openExam(course, variant.id, false, selected)
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(messageOf(e));
      });
    return () => {
      active = false;
    };
  }, [course, variant.id, retry, selected]);
  if (error)
    return (
      <p role="alert">
        {error} <button onClick={() => setRetry((n) => n + 1)}>Повторить</button>
      </p>
    );
  if (!data) return <p role="status">Открываем задания…</p>;
  return (
    <>
      {data.history.length > 1 && (
        <label>
          Попытка{' '}
          <select value={data.attempt.id} onChange={(e) => setSelected(e.target.value)}>
            {data.history.map((a) => (
              <option key={a.id} value={a.id}>
                {new Date(a.started_at).toLocaleString('ru-RU')} ·{' '}
                {a.submitted_at ? 'Сдана' : 'В процессе'}
              </option>
            ))}
          </select>
        </label>
      )}
      <Solver
        key={data.attempt.id}
        course={course}
        variant={variant}
        material={data.material}
        initial={data.attempt}
        restart={async () => setData(await openExam(course, variant.id, true))}
      />
    </>
  );
}

function Solver({
  course,
  variant,
  material,
  initial,
  restart,
}: {
  course: string;
  variant: VariantRow;
  material: Material;
  initial: Attempt;
  restart: () => Promise<void>;
}) {
  const [attempt, setAttempt] = useState(initial);
  const current = useRef(initial);
  const queue = useRef(Promise.resolve());
  const [index, setIndex] = useState(() => {
    const number = Number(new URLSearchParams(window.location.search).get('task'));
    const requested = material.tasks.findIndex((task) => task.number === number);
    return requested < 0 ? initial.current_number - 1 : requested;
  });
  const [edits, setEdits] = useState<Record<number, Grid>>({});
  const pending = useRef<{ number: number; grid: Grid } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const conflict = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const stepper = useRef<HTMLDivElement>(null);
  const oldTop = useRef<number | null>(null);
  const { has, toggle } = useFavorites(course);
  const task = material.tasks[index];
  const key = examFavoriteKey(task.id);
  const path = attemptPath(course, variant.id) + '/' + initial.id;
  const result = attempt.result;
  const grid =
    edits[task.number] ?? attempt.drafts[task.number] ?? attempt.answers[task.number] ?? [];
  const count = Object.values(attempt.answers).filter(filled).length;

  const report = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 409) conflict.current = true;
    setMessage(
      conflict.current ? 'Попытка изменилась в другой вкладке. Обновите страницу.' : messageOf(e),
    );
  }, []);
  const write = useCallback(
    (number: number, value: Grid, save: boolean) => {
      const job = queue.current.then(async () => {
        if (conflict.current || current.current.result) return;
        const updated = await examRequest<Attempt>(path + '/answer', 'PUT', {
          version: current.current.version,
          number,
          grid: value,
          save,
        });
        current.current = updated;
        setAttempt(updated);
        if (save)
          setEdits((prev) => {
            if (prev[number] !== value) return prev;
            const next = { ...prev };
            delete next[number];
            return next;
          });
        setMessage('');
      });
      queue.current = job.catch(report);
      return job;
    },
    [path, report],
  );
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (!pending.current) return;
    const { number, grid: value } = pending.current;
    pending.current = null;
    void write(number, value, false);
  }, [write]);
  useEffect(
    () => () => {
      flush();
    },
    [flush],
  ); // flush the last draft when leaving this attempt
  function edit(value: Grid) {
    setEdits((prev) => ({ ...prev, [task.number]: value }));
    pending.current = { number: task.number, grid: value };
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 450);
  }
  async function save() {
    if (busy || result || conflict.current) return;
    clearTimeout(timer.current);
    pending.current = null;
    setBusy(true);
    try {
      await write(task.number, grid, true);
    } catch {
      /* The queued request reports its error. */
    } finally {
      setBusy(false);
    }
  }
  function select(next: number) {
    flush();
    oldTop.current = stepper.current?.getBoundingClientRect().top ?? null;
    setIndex(next);
  }
  useLayoutEffect(() => {
    if (oldTop.current !== null && stepper.current)
      window.scrollBy(0, stepper.current.getBoundingClientRect().top - oldTop.current);
    oldTop.current = null;
  }, [index]);
  async function finish() {
    if (busy) return;
    setBusy(true);
    try {
      if (result) await restart();
      else {
        flush();
        await queue.current;
        if (conflict.current) return;
        const updated = await examRequest<Attempt>(path + '/submit', 'POST', {
          version: current.current.version,
        });
        current.current = updated;
        setAttempt(updated);
        setEdits({});
      }
      dialog.current?.close();
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  const markers = material.tasks.map((item, i) => {
    const number = item.number;
    if (result) {
      const row = result.rows[i];
      if (!filled(attempt.answers[number])) return { state: 'skipped', label: 'Без ответа' };
      return row.points === row.max
        ? { state: 'correct', label: 'Верно' }
        : { state: 'incorrect', label: row.points ? 'Частично верно' : 'Неверно' };
    }
    const saved =
      filled(attempt.answers[number]) &&
      !Object.hasOwn(edits, number) &&
      !Object.hasOwn(attempt.drafts, number);
    return saved
      ? { state: 'saved', label: 'Ответ сохранён' }
      : { state: 'empty', label: 'Не сохранено' };
  });
  const locked = busy || !!result || conflict.current;
  const ask = () => {
    flush();
    dialog.current?.showModal();
  };
  return (
    <section className={s.exam} aria-label="Решение варианта">
      <header>
        <p>
          {variant.year} · КИМ {material.kim}
        </p>
        <h1>{variant.name}</h1>
      </header>
      <WorkTaskCard
        index={index}
        task={undefined}
        favoriteEnabled
        favored={has(key)}
        toggleFavorite={() => toggle(key)}
        open={false}
        onToggle={() => {}}
        heading={
          <>
            <span
              className={s.counter}
              aria-label={`Сохранено ${count} из ${material.tasks.length}`}
            >
              <strong>
                {count} / {material.tasks.length}
              </strong>{' '}
              сохранено
            </span>
            <div ref={stepper} className={n.qStepper}>
              <Stepper
                fitToWidth
                count={material.tasks.length}
                index={index}
                markers={markers}
                onSelect={select}
              />
            </div>
            <span className={n.qDivider} aria-hidden="true" />
          </>
        }
        footer={
          <div className={s.controls}>
            <ExamAnswer
              task={task}
              grid={grid}
              locked={locked}
              edit={edit}
              save={() => void save()}
            />
            {!result && (
              <div className={s.buttons}>
                <button disabled={locked || markers[index].state === 'saved'} onClick={save}>
                  {markers[index].state === 'saved' ? 'Сохранено' : 'Сохранить'}
                </button>
                <button disabled={locked || !filled(grid)} onClick={() => edit([])}>
                  Очистить
                </button>
              </div>
            )}
          </div>
        }
      >
        <ExamCondition task={task} />
      </WorkTaskCard>
      {!result && (
        <button className={s.finish} onClick={ask} disabled={busy}>
          Завершить вариант →
        </button>
      )}
      {result && (
        <section className={s.results}>
          <h2>Результат варианта</h2>
          <div className={s.score}>
            <span>
              Первичный балл <strong>{result.primary} из 29</strong>
            </span>
            {result.secondary !== null && <span>{result.secondary} / 100</span>}
            <button onClick={ask}>Решать заново</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>№</th>
                <th>Ваш ответ</th>
                <th>Правильный ответ</th>
                <th>Балл</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r, i) => (
                <tr key={r.number}>
                  <td>
                    <button
                      onClick={() => {
                        select(i);
                        stepper.current?.scrollIntoView({ block: 'center' });
                      }}
                    >
                      {r.number}
                    </button>
                  </td>
                  <td>{asText(attempt.answers[r.number])}</td>
                  <td>{r.key}</td>
                  <td>
                    {r.points} / {r.max}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {message && <p role="alert">{message}</p>}
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-labelledby="exam-confirm"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h2 id="exam-confirm">{result ? 'Решать заново?' : 'Завершить вариант?'}</h2>
        <p>
          {result
            ? 'Предыдущая попытка сохранится в истории.'
            : 'На проверку отправятся только сохранённые ответы.'}
        </p>
        {!result && (
          <p>
            Сохранено ответов{' '}
            <strong>
              <strong>
                {count} / {material.tasks.length}
              </strong>{' '}
              сохранено
            </strong>
          </p>
        )}
        {message && <p role="alert">{message}</p>}
        <footer>
          <button
            className="btn btn-sm btn-outline"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Назад
          </button>
          <button className="btn btn-sm btn-primary" disabled={busy} onClick={finish}>
            {result ? 'Начать заново' : 'Сдать на проверку'}
          </button>
        </footer>
      </dialog>
    </section>
  );
}
