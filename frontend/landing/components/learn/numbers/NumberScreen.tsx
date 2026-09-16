'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

import { type Face } from '@/lib/content-api';
import { getCard } from '@/lib/numbers-data';
import { useNumberContent, type NumberBlock } from '@/lib/number-content';
import { useWorksDone } from '@/lib/works-done';

import styles from './NumberScreen.module.css';

/**
 * Страница номера. Источник истины — сервис `content` (выгрузка Google Drive): грани
 * КР/ДЗ/NEW/Повторение, в каждой блоки = реальные папки-грани, у блока задачи это
 * реальные картинки заданий с ответом по кнопке «Показать ответ». Сколько блоков и
 * повторений в выгрузке, столько и показываем; порядок/названия уточнятся позже из
 * админки. Отметка «пройдено» на блоке — реальная запись прогресса (namespace
 * `works`, id `<номер>:<слаг-грани>`).
 *
 * Прежний мок (numbers-data/plan-data) к действительности отношения не имеет и здесь
 * больше не используется (кроме `getCard` — это кодификатор ЕГЭ: номер и его тема).
 * Видео/таймкоды/избранное появятся позже; сейчас «заполняем то что есть».
 */

/* ── Иконки колонок (Tabler outline, инлайн — без внешних зависимостей) ──────── */
const svgBase = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function IconPencil() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M4 20h4l10.5 -10.5a2.83 2.83 0 1 0 -4 -4l-10.5 10.5v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}
function IconHome() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M5 12l-2 0l9 -9l9 9l-2 0" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" />
      <path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6" />
    </svg>
  );
}
function IconSparkles() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z" />
      <path d="M16 6a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z" />
      <path d="M9 9a3 3 0 0 1 3 3a3 3 0 0 1 3 -3a3 3 0 0 1 -3 -3a3 3 0 0 1 -3 3z" />
    </svg>
  );
}
function IconRefresh() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" />
      <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />
    </svg>
  );
}
/** Приложенный файл с входными данными (задачи, которые нужно решать программой). */
function IconFileDownload() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z" />
      <path d="M12 17v-6" />
      <path d="M9.5 14.5l2.5 2.5l2.5 -2.5" />
    </svg>
  );
}

const FACE_META: Record<Face, { icon: ReactNode; heading: string }> = {
  kr: { icon: <IconPencil />, heading: 'Классная работа' },
  dz: { icon: <IconHome />, heading: 'Домашнее задание' },
  new: { icon: <IconSparkles />, heading: 'NEW' },
  repeat: { icon: <IconRefresh />, heading: 'Повторение' },
};

/** Порядок колонок-граней в обзоре. */
const COLUMN_ORDER: Face[] = ['kr', 'dz', 'repeat', 'new'];

/** id отметки «пройдено» блока (namespace `works`): номер + слаг-грань уникальны. */
function workId(cardId: string, blockId: string): string {
  return `${cardId}:${blockId}`;
}

function CheckMark({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        pathLength={1}
        d="M6 12.5 L10 16.5 L18 7.5"
        stroke="#fff"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Markdown условия: единый набор плагинов (GFM-таблицы + формулы KaTeX). */
function CondMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
      {children}
    </ReactMarkdown>
  );
}

/** Разбивает условие на текст ДО таблицы, саму таблицу и текст ПОСЛЕ. Нужно, чтобы у
 *  «гибридной» задачи таблица и картинка-иллюстрация встали в одну строку, а интро и
 *  вопрос остались на всю ширину. Таблица — непрерывный блок строк, начинающихся с «|». */
function splitAtTable(md: string): { before: string; table: string; after: string } {
  const lines = md.split('\n');
  const start = lines.findIndex((l) => l.trim().startsWith('|'));
  if (start === -1) return { before: md, table: '', after: '' };
  let end = start;
  while (end + 1 < lines.length && lines[end + 1].trim().startsWith('|')) end++;
  return {
    before: lines.slice(0, start).join('\n').trim(),
    table: lines.slice(start, end + 1).join('\n'),
    after: lines
      .slice(end + 1)
      .join('\n')
      .trim(),
  };
}

/** Маркер места крупной картинки-иллюстрации ВНУТРИ текста условия (текст →
 *  картинка на всю ширину → текст), например №3: большой скриншот базы данных
 *  между вступлением и вопросом. В отличие от splitAtTable (компактная
 *  иллюстрация рядом с таблицей), тут картинка встаёт отдельным блоком. */
const FIGURE_MARKER = '[РИСУНОК]';
function splitAtFigureMarker(md: string): { before: string; after: string } | null {
  const idx = md.indexOf(FIGURE_MARKER);
  if (idx === -1) return null;
  return {
    before: md.slice(0, idx).trim(),
    after: md.slice(idx + FIGURE_MARKER.length).trim(),
  };
}

export function NumberScreen({
  courseId,
  cardId,
  initialFace,
  initialBlock,
  initialTask,
}: {
  courseId: string;
  cardId: string;
  initialFace?: Face;
  initialBlock?: string;
  initialTask?: number;
}) {
  const card = getCard(cardId);
  const { faces, ready } = useNumberContent(courseId, cardId);
  const works = useWorksDone(courseId);
  const [open, setOpen] = useState<{ face: Face; blockId: string } | null>(
    initialFace && initialBlock ? { face: initialFace, blockId: initialBlock } : null,
  );

  if (!card) return null; // страница гейтит через notFound()

  const blocksByFace = new Map<Face, NumberBlock[]>();
  for (const group of faces ?? []) blocksByFace.set(group.face, group.blocks);

  // Разбор блока.
  if (open) {
    const block = (blocksByFace.get(open.face) ?? []).find((b) => b.id === open.blockId);
    if (block) {
      return (
        <BlockDetail
          face={open.face}
          block={block}
          initialTask={initialTask}
          onBack={() => setOpen(null)}
        />
      );
    }
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.numHead}>
          <span className={styles.huge}>{card.label.replace('№', '')}</span>
          <div className={styles.numMeta}>
            <span className={styles.numEye}>Номер</span>
            {card.topic && <span className={styles.numTopic}>{card.topic}</span>}
          </div>
        </header>
        <div className={styles.board} aria-busy={!ready}>
          <div className={styles.head}>
            {COLUMN_ORDER.map((f) => (
              <div key={f} className={styles.colHead}>
                <span className={styles.colIcon}>{FACE_META[f].icon}</span>
                <span className={styles.colTitle}>{FACE_META[f].heading}</span>
              </div>
            ))}
          </div>
          <div className={styles.grid}>
            {COLUMN_ORDER.map((f) => {
              const blocks = blocksByFace.get(f) ?? [];
              return (
                <div key={f} className={styles.col}>
                  <div className={styles.cards}>
                    {blocks.length === 0 ? (
                      <p className={styles.empty}>{ready ? 'Пока нет работ' : 'Загрузка…'}</p>
                    ) : (
                      blocks.map((b) => {
                        const id = workId(cardId, b.id);
                        const checked = works.has(id);
                        return (
                          <div
                            key={b.id}
                            className={`${styles.card} ${checked ? styles.cardDone : ''}`}
                          >
                            <span className={styles.bar} aria-hidden="true" />
                            <button
                              type="button"
                              className={styles.cardBody}
                              onClick={() => setOpen({ face: f, blockId: b.id })}
                            >
                              <span className={styles.cardTitle}>{b.badge}</span>
                            </button>
                            <button
                              type="button"
                              className={`${styles.check} ${checked ? styles.checkOn : ''}`}
                              aria-pressed={checked}
                              aria-label={
                                checked
                                  ? `${b.badge}: снять отметку «пройдено»`
                                  : `${b.badge}: отметить «пройдено»`
                              }
                              onClick={() => works.toggle(id)}
                            >
                              <CheckMark className={styles.checkTick} />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Разбор блока: карусель-степпер по задачам, карточка активной задачи (картинка
 * задания = условие, «Показать ответ» раскрывает реальный ответ). Отметку «пройдено»
 * ставят на весь блок из списка работ, на самой карточке задачи её нет.
 */
function BlockDetail({
  face,
  block,
  initialTask,
  onBack,
}: {
  face: Face;
  block: NumberBlock;
  initialTask?: number;
  onBack: () => void;
}) {
  const count = block.tasks.length;
  const [i, setI] = useState(initialTask ? Math.min(initialTask, count) - 1 : 0);
  const [open, setOpen] = useState(false);
  const index = Math.min(Math.max(i, 0), Math.max(count - 1, 0));
  const task = block.tasks[index];
  const select = (n: number) => {
    setI(n);
    setOpen(false);
  };

  return (
    <div className={`container ${styles.detail}`}>
      <button type="button" className={styles.back} onClick={onBack}>
        ← К номеру
      </button>
      {count > 0 && <Stepper count={count} index={index} onSelect={select} />}
      <article className={`${styles.qCard}${open ? ` ${styles.qCardOpen}` : ''}`}>
        <div className={styles.qTop}>
          <span className={styles.qBadge}>
            {FACE_META[face].heading} · Задача {index + 1}
          </span>
        </div>
        <div className={styles.qRule} />
        <div className={styles.qCond}>
          {!task ? (
            <p className={styles.condEmpty}>В этом блоке пока нет заданий.</p>
          ) : task.body_text && task.figure_url && splitAtFigureMarker(task.body_text) ? (
            // Условие текстом, а посреди него — крупная картинка на всю ширину
            // (текст → картинка → текст), например №3: скриншот базы данных
            // между вступлением и вопросом.
            (() => {
              const { before, after } = splitAtFigureMarker(task.body_text)!;
              return (
                <div className={styles.condText}>
                  {before && <CondMarkdown>{before}</CondMarkdown>}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className={styles.condFigureFull}
                    src={task.figure_url}
                    alt={`Иллюстрация к задаче ${index + 1}`}
                  />
                  {after && <CondMarkdown>{after}</CondMarkdown>}
                </div>
              );
            })()
          ) : task.body_text && task.figure_url ? (
            // Гибрид: интро и вопрос на всю ширину, а таблица и картинка-иллюстрация
            // (граф-схема/чертёж) стоят в одной строке — картинка на уровне таблицы,
            // справа от неё.
            (() => {
              const { before, table, after } = splitAtTable(task.body_text);
              return (
                <div className={`${styles.condText} ${styles.condHasFig}`}>
                  {before && <CondMarkdown>{before}</CondMarkdown>}
                  <div className={styles.tableRow}>
                    {table && (
                      <div className={styles.tableWrap}>
                        <CondMarkdown>{table}</CondMarkdown>
                      </div>
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={styles.condFigure}
                      src={task.figure_url}
                      alt={`Иллюстрация к задаче ${index + 1}`}
                    />
                  </div>
                  {after && <CondMarkdown>{after}</CondMarkdown>}
                </div>
              );
            })()
          ) : task.body_text ? (
            // Условие только текстом (markdown), без иллюстрации.
            <div className={styles.condText}>
              <CondMarkdown>{task.body_text}</CondMarkdown>
            </div>
          ) : (
            // В задании есть рисунок/схема — показываем картинку условия.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className={styles.condImg}
              src={task.image_url}
              alt={`Условие задачи ${index + 1}`}
            />
          )}
        </div>
        <div className={styles.qRule} />
        <div className={styles.qActions}>
          {task?.file_url &&
            (task.file_url_b ? (
              // Два варианта входных данных (например №27) — подписанные кнопки «А»/«Б».
              <>
                <a
                  href={task.file_url}
                  download
                  className={`${styles.fileBtn} ${styles.fileBtnLabeled}`}
                  aria-label="Скачать файл с входными данными, вариант А"
                >
                  <IconFileDownload />
                  <span className={styles.fileBtnText}>А</span>
                </a>
                <a
                  href={task.file_url_b}
                  download
                  className={`${styles.fileBtn} ${styles.fileBtnLabeled}`}
                  aria-label="Скачать файл с входными данными, вариант Б"
                >
                  <IconFileDownload />
                  <span className={styles.fileBtnText}>Б</span>
                </a>
              </>
            ) : (
              <a
                href={task.file_url}
                download
                className={styles.fileBtn}
                aria-label="Скачать файл с входными данными"
              >
                <IconFileDownload />
              </a>
            ))}
          <button
            type="button"
            className={`${styles.revealBtn}${open ? ` ${styles.revealOpen}` : ''}`}
            aria-expanded={open}
            disabled={!task}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Скрыть ответ' : 'Показать ответ'}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
        {open && task && (
          <div className={styles.answer}>
            <div className={`${styles.ansRow} ${styles.ansRowAnswer}`}>
              <span className={styles.ansLabel}>Ответ</span>
              <span className={styles.ansValue}>{task.answer ?? 'ответ пока не добавлен'}</span>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

/**
 * Карусель-степпер: шкала из `count` засечек, активная — «бегунок» с номером, который
 * едет к выбранной задаче с приседанием. Позиция бегунка меряется в пикселях (ref) и
 * обновляется при навигации и ресайзе.
 */
function Stepper({
  count,
  index,
  onSelect,
}: {
  count: number;
  index: number;
  onSelect: (i: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const prevIndex = useRef(index);
  const [resizeTick, setResizeTick] = useState(0);

  useEffect(() => {
    const onResize = () => setResizeTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const tick = track.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (!tick) return;
    const animate = prevIndex.current !== index;
    const tr = track.getBoundingClientRect();
    const kr = tick.getBoundingClientRect();
    if (!animate) thumb.style.transition = 'none';
    thumb.style.left = `${kr.left - tr.left - 3}px`;
    thumb.style.width = `${kr.width + 6}px`;
    if (!animate) {
      void thumb.offsetWidth;
      thumb.style.transition = '';
    } else {
      thumb.classList.remove(styles.flow);
      void thumb.offsetWidth; // рестарт keyframe-анимации приседания
      thumb.classList.add(styles.flow);
    }
    prevIndex.current = index;
  }, [index, count, resizeTick]);

  return (
    <div className={styles.carousel}>
      <div className={styles.stepTop}>
        <span className={styles.stepLabel}>
          Задача {index + 1} <span>/ {count}</span>
        </span>
      </div>
      <div className={styles.step}>
        <button
          type="button"
          className={styles.navBtn}
          disabled={index === 0}
          onClick={() => onSelect(index - 1)}
          aria-label="Предыдущая задача"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <div className={styles.stepTrack} ref={trackRef}>
          {Array.from({ length: count }, (_, k) => (
            <button
              key={k}
              type="button"
              className={styles.stepTick}
              data-i={k}
              onClick={() => onSelect(k)}
              aria-label={`Задача ${k + 1}`}
            >
              <span className={styles.stepNum}>{k + 1}</span>
            </button>
          ))}
          <div className={styles.stepThumb} ref={thumbRef}>
            {index + 1}
          </div>
        </div>
        <button
          type="button"
          className={styles.navBtn}
          disabled={index === count - 1}
          onClick={() => onSelect(index + 1)}
          aria-label="Следующая задача"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
