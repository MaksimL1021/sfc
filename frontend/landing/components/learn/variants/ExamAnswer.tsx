import type { ClipboardEvent, KeyboardEvent } from 'react';
import type { ExamTask, Grid } from '@/lib/variant-exam';
import { IconFileDownload } from '../numbers/TaskCondition';
import n from '../numbers/NumberScreen.module.css';
import s from './Exam.module.css';

export function ExamAnswer({
  task,
  grid,
  locked,
  edit,
  save,
}: {
  task: ExamTask;
  grid: Grid;
  locked: boolean;
  edit: (v: Grid) => void;
  save: () => void;
}) {
  const single = task.rows === 1 && task.columns === 1;
  const paired = task.number === 27 && task.rows === 2 && task.files.length === 2;
  function write(row: number, col: number, values: Grid) {
    const next = Array.from({ length: task.rows }, (_, r) =>
      Array.from({ length: task.columns }, (_, c) => grid[r]?.[c] ?? ''),
    );
    values.slice(0, task.rows - row).forEach((line, i) =>
      line.slice(0, task.columns - col).forEach((v, j) => {
        next[row + i][col + j] = v;
      }),
    );
    while (next.length && next[next.length - 1].every((cell) => cell === '')) next.pop();
    edit(next);
  }
  function paste(e: ClipboardEvent<HTMLInputElement>, r: number, c: number) {
    if (single || locked) return;
    const value = e.clipboardData.getData('text').trimEnd();
    if (!/[\s,;]/.test(value)) return;
    e.preventDefault();
    write(
      r,
      c,
      value
        .split(/\r\n|\r|\n/)
        .map((line) =>
          (line.includes('\t') ? line.split('\t') : line.trim().split(/[ ,;]+/)).map((cell) =>
            cell.trim().slice(0, 60),
          ),
        ),
    );
  }
  function navigate(e: KeyboardEvent<HTMLInputElement>, r: number, c: number) {
    if (e.key === 'Enter' && !locked) {
      e.preventDefault();
      save();
      return;
    }
    if (single || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return;
    const delta = (
      { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<
        string,
        number[]
      >
    )[e.key];
    if (!delta) return;
    e.preventDefault();
    const target = e.currentTarget
      .closest('fieldset')
      ?.querySelector<HTMLInputElement>(`[data-cell="${r + delta[0]}-${c + delta[1]}"]`);
    target?.focus();
    if (target) target.setSelectionRange(target.value.length, target.value.length);
  }
  const files = task.files.map((f, i) => (
    <a
      key={i}
      className={n.fileBtn}
      href={f.url}
      download={f.name}
      title={f.name}
      aria-label={'Скачать ' + f.name}
    >
      {paired ? i === 0 ? 'А' : 'Б' : <IconFileDownload />}
    </a>
  ));
  return (
    <fieldset className={s.fields} aria-label="Ответ">
      {!paired && files.length > 0 && <div className={s.files}>{files}</div>}
      {Array.from({ length: task.rows }, (_, r) => (
        <div key={r} className={s.row}>
          {paired && files[r]}
          {task.number === 25 && task.rows > 1 && <small>{r + 1}</small>}
          {Array.from({ length: task.columns }, (_, c) => (
            <input
              key={c}
              data-cell={r + '-' + c}
              className={single ? s.single : s.cell}
              value={grid[r]?.[c] ?? ''}
              readOnly={locked}
              aria-label={single ? 'Ваш ответ' : `Строка ${r + 1}, столбец ${c + 1}`}
              maxLength={single ? 2048 : 60}
              onPaste={(e) => paste(e, r, c)}
              onKeyDown={(e) => navigate(e, r, c)}
              onChange={(e) =>
                write(r, c, [[single ? e.target.value : e.target.value.replace(/\s/g, '')]])
              }
            />
          ))}
        </div>
      ))}
    </fieldset>
  );
}
