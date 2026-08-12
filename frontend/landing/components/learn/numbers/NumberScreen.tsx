'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { favoriteId, useFavorites, type FavoriteTask } from '@/lib/favorites';
import {
  buildTopicTable,
  cardFiles,
  numberContent,
  type Block,
  type Face,
  type NumberFile,
} from '@/lib/numbers-data';
import { useNumberWorkDone } from '@/lib/use-number-work-done';

import { CodeBlock } from './CodeBlock';
import { RAZBOR_TASKS, TaskCondition } from './razborContent';
import { WorkCover } from './WorkCover';
import { WorkMedia } from './WorkMedia';
import styles from './NumberScreen.module.css';

type Ctx = {
  cardId: string;
  cardLabel: string;
  files: NumberFile[];
  face: Face;
  faceLabel: string;
  /** Индекс работы в рамках грани (0-based) — для КР/ДЗ это тот же индекс, что и
   *  в шаге маршрута «Плана» (`itemId`). */
  index: number;
};
type FavApi = { has: (id: string) => boolean; toggle: (fav: FavoriteTask) => void };

const FACE_LABEL: Record<Face, string> = { kr: 'КР', dz: 'ДЗ', new: 'NEW', repeat: 'Повторение' };

/** Подпись отметки в теле работы: не приказ («отметить…»), а утверждение, которое
 *  ученик подтверждает галочкой. Не меняется от состояния: отмечено или нет,
 *  показывают сама галочка и заливка блока. Названия работ разного рода («работа
 *  пройдена», но «задание пройдено»), поэтому держим готовые фразы на грань, а не
 *  собираем строку из кусков. Отметка про работу целиком, а не про открытую задачу. */
const WORK_DONE_LABEL: Record<Face, string> = {
  kr: 'Классная работа пройдена',
  dz: 'Домашнее задание пройдено',
  new: 'Новый тип пройден',
  repeat: 'Повторение пройдено',
};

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

/** Иконка колонки-грани (в брендовом зелёном). Отметку «пройдено» можно ставить на
 *  любой работе любой грани (см. чекбокс в карточке). */
const FACE_META: Record<Face, { icon: ReactNode }> = {
  kr: { icon: <IconPencil /> },
  dz: { icon: <IconHome /> },
  new: { icon: <IconSparkles /> },
  repeat: { icon: <IconRefresh /> },
};

/**
 * Страница номера — «тёплая светлая тема со статусами»: кремовый борд, колонка «№»
 * и 4 колонки-грани (Классная работа · Домашнее задание · NEW · Повторение), в каждой
 * карточки-работы (КР1, ДЗ1…) с акцент-полосой цвета грани. Клик по карточке открывает
 * разбор (видео + таймкоды + карусель). Галочка на любой карточке — реальная отметка
 * «пройдено» (`useNumberWorkDone`): у КР/ДЗ это та же запись, что и у шага маршрута
 * в «Плане» (namespace `plan`) — отметка тут и там одна и та же; у Повторения/NEW,
 * которых в маршруте нет, свой namespace `works`. Та же отметка считается в
 * статистику граней на сетке «Номера» (`cardFaceStats`).
 * `initialFace`/`initialBlock` (диплинк из «Избранного») открывают работу сразу,
 * `initialTask` (1-based) — на нужной задаче.
 * Названия/темы работ из buildTopicTable; сами задачи (условия, ответы) — mock.
 */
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
  const [open, setOpen] = useState<{ section: Face; id: string } | null>(
    initialFace && initialBlock ? { section: initialFace, id: initialBlock } : null,
  );
  const fav = useFavorites(courseId);
  const done = useNumberWorkDone(courseId);

  const table = buildTopicTable(cardId);
  const content = numberContent(cardId);
  if (!table || !content) return null; // страница гейтит через notFound()

  const favApi: FavApi = { has: fav.has, toggle: fav.toggle };

  // Разбор работы.
  if (open) {
    const blocks = open.section === 'new' ? content.bundles : content[open.section];
    const index = blocks.findIndex((b) => b.id === open.id);
    const block = index < 0 ? undefined : blocks[index];
    if (block) {
      const ctx: Ctx = {
        cardId,
        cardLabel: `№${table.numberDisplay}`,
        files: cardFiles(cardId),
        face: open.section,
        faceLabel: FACE_LABEL[open.section],
        index,
      };
      return (
        <BlockDetail
          ctx={ctx}
          block={block}
          favApi={favApi}
          done={done}
          initialTask={initialTask}
          onBack={() => setOpen(null)}
        />
      );
    }
  }

  return (
    <div className={styles.page}>
      <div className="container">
        {/* Номер вынесен наверх крупной цифрой; в таблице столбца «№» больше нет. */}
        <header className={styles.numHead}>
          <span className={styles.huge}>{table.numberDisplay}</span>
          <div className={styles.numMeta}>
            <span className={styles.numEye}>Номер</span>
            {table.title && <span className={styles.numTopic}>{table.title}</span>}
          </div>
        </header>
        <div className={styles.board}>
          {/* Шапка — ОДНА сплошная зелёная полоса (не 4 сегмента), поэтому между
              гранями в ней нет субпиксельных швов. */}
          <div className={styles.head}>
            {table.columns.map((c) => (
              <div key={c.key} className={styles.colHead}>
                <span className={styles.colIcon}>{FACE_META[c.key].icon}</span>
                <span className={styles.colTitle}>{c.heading}</span>
              </div>
            ))}
          </div>
          <div className={styles.grid}>
            {table.columns.map((c) => {
              return (
                <div key={c.key} className={styles.col}>
                  <div className={styles.cards}>
                    {c.works.length === 0 ? (
                      c.key === 'new' ? (
                        <div className={styles.newEmpty}>
                          <p className={styles.newEmptyText}>
                            За этот год новых типов задач в этом номере не появилось.
                          </p>
                        </div>
                      ) : (
                        <p className={styles.empty}>Пока нет работ</p>
                      )
                    ) : (
                      c.works.map((w, i) => {
                        // Любой блок можно отметить «пройдено» вручную. Отметка красит
                        // блок и полосу слева; всегда переключается.
                        const checked = done.isDone(cardId, c.key, w.id, i);
                        return (
                          <div
                            key={w.id}
                            className={`${styles.card} ${checked ? styles.cardDone : ''}`}
                          >
                            <span className={styles.bar} aria-hidden="true" />
                            <button
                              type="button"
                              className={styles.cardBody}
                              onClick={() => setOpen({ section: c.key, id: w.id })}
                            >
                              <span className={styles.cardTitle}>{w.name}</span>
                            </button>
                            <button
                              type="button"
                              className={`${styles.check} ${checked ? styles.checkOn : ''}`}
                              aria-pressed={checked}
                              aria-label={
                                checked
                                  ? `${w.badge}: снять отметку «пройдено»`
                                  : `${w.badge}: отметить «пройдено»`
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                done.toggle(cardId, c.key, w.id, i);
                              }}
                            >
                              <svg
                                className={styles.checkTick}
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                              >
                                <path
                                  className={styles.checkPath}
                                  pathLength={1}
                                  d="M6 12.5 L10 16.5 L18 7.5"
                                  stroke="#fff"
                                  strokeWidth={2.5}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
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
 * Разбор работы: кнопка «назад», видео, карусель-степпер по задачам и карточка активной
 * задачи (пилюля-номер, разделители, «Показать ответ» → таймкод → решение → ответ).
 * Условие/код — заглушки: в данных их пока нет (подставятся из базы позже).
 */
function BlockDetail({
  ctx,
  block,
  favApi,
  done,
  initialTask,
  onBack,
}: {
  ctx: Ctx;
  block: Block;
  favApi: FavApi;
  done: ReturnType<typeof useNumberWorkDone>;
  /** Задача, с которой открыть разбор (1-based). Диплинк из «Избранного». */
  initialTask?: number;
  onBack: () => void;
}) {
  // Номер из ссылки зажимаем в границы работы: параметр приходит из адреса, а его
  // правит кто угодно.
  const [i, setI] = useState(initialTask ? Math.min(initialTask, RAZBOR_TASKS.length) - 1 : 0);
  const [open, setOpen] = useState(false);
  // Позиция плеера живёт отдельно от активной задачи: клик по таймкоду перематывает
  // видео, но карточку задачи под ним не трогает (её переключает только степпер).
  const [at, setAt] = useState(0);
  const task = RAZBOR_TASKS[i];
  const count = RAZBOR_TASKS.length;
  // Один таймкод — момент, где в видео начинается разбор задачи.
  const jump = task.tc;
  // Номер входит в id: «КР1, задача 7» есть у каждого номера курса.
  const taskId = favoriteId(ctx.cardId, block.id, i + 1);
  const starred = favApi.has(taskId);
  const fav: FavoriteTask = {
    id: taskId,
    cardId: ctx.cardId,
    cardLabel: ctx.cardLabel,
    face: ctx.face,
    faceLabel: ctx.faceLabel,
    blockId: block.id,
    blockTitle: block.title,
    taskLabel: `Задача ${i + 1}`,
    kind: 'kr',
    answer: task.answer,
    jump,
  };
  const isDone = done.isDone(ctx.cardId, ctx.face, block.id, ctx.index);
  const doneLabel = WORK_DONE_LABEL[ctx.face];
  const select = (n: number) => {
    setI(n);
    setOpen(false);
  };
  return (
    <div className={`container ${styles.detail}`}>
      {/* Возврат в таблицу номера: называем место назначения, а не содержимое,
          иначе «Все работы» не говорит, чьи именно это работы. */}
      <button type="button" className={styles.back} onClick={onBack}>
        ← К номеру
      </button>
      {/* Обложка работы: номер с названием, тип работы и подтема плюс рисунок номера.
          Сам блок (плеер + таймкоды + отметка) общий со страницей информационного
          блока маршрута, поэтому живёт в WorkMedia. */}
      <WorkMedia
        cover={<WorkCover cardId={ctx.cardId} blockId={block.id} className={styles.videoCover} />}
        videoLabel={`Видео разбора: ${block.title}, позиция ${RAZBOR_TASKS[at].tc}`}
        timecodes={RAZBOR_TASKS.map((t, k) => ({ tc: t.tc, label: `Задача ${k + 1}` }))}
        at={at}
        onSeek={setAt}
        doneLabel={doneLabel}
        isDone={isDone}
        onToggleDone={() => done.toggle(ctx.cardId, ctx.face, block.id, ctx.index)}
      />
      <Stepper count={count} index={i} onSelect={select} />
      <article className={`${styles.qCard}${open ? ` ${styles.qCardOpen}` : ''}`}>
        <div className={styles.qTop}>
          <span className={styles.qBadge}>Задача {i + 1}</span>
          <button
            type="button"
            className={`${styles.favStar}${starred ? ` ${styles.favStarOn}` : ''}`}
            aria-pressed={starred}
            aria-label={starred ? 'Убрать из избранного' : 'Добавить в избранное'}
            onClick={() => favApi.toggle(fav)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9L3.42 9.63l5.93-.86z" />
            </svg>
          </button>
        </div>
        <div className={styles.qRule} />
        <div className={styles.qCond}>
          <TaskCondition index={i} />
        </div>
        <div className={styles.qRule} />
        <div className={styles.qActions}>
          {/* Файлы с данными к задаче: есть не у всех номеров, а у №27 их два (А и Б).
              Список в numbers-data; сами файлы кладутся в public/files/<номер>/,
              пока их в репозитории нет. */}
          {ctx.files.map((f) => (
            <a
              key={f.suffix}
              className={`${styles.fileBtn}${f.label ? ` ${styles.fileBtnLabeled}` : ''}`}
              href={`/files/${ctx.cardId}/${block.id}-${i + 1}${
                f.suffix ? `-${f.suffix}` : ''
              }.txt`}
              download
              aria-label={
                f.label
                  ? `Скачать файл ${f.label} к задаче ${i + 1}`
                  : `Скачать файл к задаче ${i + 1}`
              }
              title={f.label ? `Скачать файл ${f.label}` : 'Скачать файл к задаче'}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5" />
                <path d="M12 11.5v5" />
                <path d="M9.6 14.1l2.4 2.4 2.4-2.4" />
              </svg>
              {f.label && (
                <span className={styles.fileBtnText} aria-hidden="true">
                  {f.label}
                </span>
              )}
            </a>
          ))}
          <button
            type="button"
            className={`${styles.revealBtn}${open ? ` ${styles.revealOpen}` : ''}`}
            aria-expanded={open}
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
        {open && (
          <div className={styles.answer}>
            <div className={`${styles.ansRow} ${styles.ansRowTc}`}>
              <span className={styles.ansLabel}>Таймкод</span>
              <div className={styles.tcList}>
                <button
                  type="button"
                  className={styles.tcItem}
                  aria-label={`Перемотать на ${jump}`}
                  onClick={() => setAt(i)}
                >
                  <span className={styles.tcTime}>{jump}</span>
                </button>
              </div>
            </div>
            <div className={`${styles.ansRow} ${styles.ansRowCode}`}>
              <span className={styles.ansLabel}>Решение</span>
              <CodeBlock code={task.code} />
            </div>
            <div className={`${styles.ansRow} ${styles.ansRowAnswer}`}>
              <span className={styles.ansLabel}>Ответ</span>
              <span className={styles.ansValue}>{task.answer}</span>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

/**
 * Карусель-степпер: шкала из `count` засечек, активная — «бегунок» с номером, который
 * едет к выбранной задаче с приседанием (сжимается к центру). Наведение показывает
 * номер внутри засечки. Позиция бегунка меряется в пикселях (ref) и обновляется при
 * навигации и ресайзе.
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
