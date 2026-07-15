'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import {
  DEFAULT_FACE,
  FACES,
  numberContent,
  type Block,
  type Face,
  type Task,
} from '@/lib/numbers-data';

import styles from './NumberScreen.module.css';

/**
 * Экран номера (уровень 2 раздела «Номера»). Spec: Confluence «Под ключ · Раздел
 * „Номера"» + грани КР / ДЗ / Повторение / NEW. Под глобальной шапкой курса
 * появляется локальная шапка номера (№17 · КР · ДЗ · NEW · Повторение); грани
 * переключаются, не выходя из номера, по умолчанию открыта КР, выбор запоминается
 * (localStorage — «номер помнит последнюю грань»). КР/ДЗ/Повторение это список
 * блоков → блок (видео + таймкоды + карусель), NEW — связки без блоков. Тело
 * задачи оставлено заглушкой, как требует спека.
 */
export function NumberScreen({ courseId, cardId }: { courseId: string; cardId: string }) {
  const content = numberContent(cardId);
  const faceKey = `sfc:num:${courseId}:${cardId}:face`;
  const [face, setFace] = useState<Face>(DEFAULT_FACE);

  useEffect(() => {
    try {
      const f = localStorage.getItem(faceKey);
      if (f && FACES.some((o) => o.id === f)) setFace(f as Face);
    } catch {
      /* private mode — остаёмся на КР */
    }
  }, [faceKey]);

  const pick = (f: Face) => {
    setFace(f);
    try {
      localStorage.setItem(faceKey, f);
    } catch {
      /* ignore */
    }
  };

  if (!content) return null; // страница гейтит через notFound()

  return (
    <>
      <div className={styles.local}>
        <div className={`container ${styles.localInner}`}>
          <Link href={`/learn/${courseId}/numbers`} className={styles.localNum}>
            {content.card.label}
          </Link>
          <div className={styles.faces} role="tablist" aria-label="Грани номера">
            {FACES.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={f.id === face}
                className={`${styles.face}${f.id === face ? ` ${styles.faceOn}` : ''}`}
                onClick={() => pick(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.page}>
        <div className="container">
          {face === 'new' ? (
            <NewFace bundles={content.bundles} />
          ) : (
            <BlockFace key={face} blocks={content[face]} />
          )}
        </div>
      </div>
    </>
  );
}

/** КР / ДЗ / Повторение: список блоков → внутрь блока. */
function BlockFace({ blocks }: { blocks: Block[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const current = blocks.find((b) => b.id === openId) ?? null;

  if (current) {
    return (
      <div>
        <button type="button" className={styles.back} onClick={() => setOpenId(null)}>
          ← Все блоки
        </button>
        <BlockView block={current} />
      </div>
    );
  }

  return (
    <ul className={styles.blockList}>
      {blocks.map((b) => (
        <li key={b.id}>
          <button type="button" className={styles.blockRow} onClick={() => setOpenId(b.id)}>
            <span className={styles.blockTitle}>{b.title}</span>
            <span className={styles.blockMeta}>
              {b.tasks.length} задач · видео с таймкодами
            </span>
            <span className={styles.blockChevron} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** NEW: связки без блоков, у каждой своё видео + карусель. */
function NewFace({ bundles }: { bundles: Block[] }) {
  return (
    <div className={styles.bundles}>
      <p className={styles.newLead}>
        Свежие подтипы задач. У каждой связки свой разбор: первая задача разобрана с ответом,
        остальные решаешь сам.
      </p>
      {bundles.map((b) => (
        <section key={b.id} className={styles.bundle}>
          <h2 className={styles.bundleTitle}>{b.title}</h2>
          <BlockView block={b} />
        </section>
      ))}
    </div>
  );
}

/** Внутренность блока/связки: видео на весь блок + плашка таймкодов + карусель задач. */
function BlockView({ block }: { block: Block }) {
  const jump = block.timecodes[Math.min(1, block.timecodes.length - 1)]?.time ?? '00:00';
  return (
    <div>
      <div className={styles.blockHead}>
        <div className={styles.video} role="img" aria-label={`Видео разбора: ${block.title}`}>
          <span className={styles.videoPlay} aria-hidden="true" />
          <span className={styles.videoLabel}>Видео разбора · {block.title}</span>
        </div>
        <div className={styles.timecodes}>
          <div className={styles.tcHead}>Таймкоды</div>
          <ul className={styles.tcList}>
            {block.timecodes.map((tc) => (
              <li key={tc.time}>
                <button type="button" className={styles.tcItem}>
                  <span className={styles.tcTime}>{tc.time}</span>
                  <span className={styles.tcLabel}>{tc.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Carousel tasks={block.tasks} jump={jump} />
    </div>
  );
}

/** Карусель задач: на экране одна, переключаешься вперёд/назад, виден счётчик. */
function Carousel({ tasks, jump }: { tasks: Task[]; jump: string }) {
  const [i, setI] = useState(0);
  const task = tasks[i];
  return (
    <div className={styles.carousel}>
      <div className={styles.carHead}>
        <span className={styles.carPos}>
          Задача {i + 1} / {tasks.length}
        </span>
        <div className={styles.carNav}>
          <button
            type="button"
            className={styles.carBtn}
            disabled={i === 0}
            onClick={() => setI((v) => v - 1)}
            aria-label="Предыдущая задача"
          >
            ‹
          </button>
          <button
            type="button"
            className={styles.carBtn}
            disabled={i === tasks.length - 1}
            onClick={() => setI((v) => v + 1)}
            aria-label="Следующая задача"
          >
            ›
          </button>
        </div>
      </div>
      <TaskCard key={task.id} task={task} jump={jump} />
    </div>
  );
}

type Verdict = 'correct' | 'incorrect' | 'empty';

/** Карточка задачи. КР-тип: решение с ответом в конце, без ввода. ДЗ-тип: поле
 * ввода + «Ответить» (Верно/Неверно/Введите ответ), решение без ответа. */
function TaskCard({ task, jump }: { task: Task; jump: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [verdict, setVerdict] = useState<Verdict | null>(null);

  const check = () => {
    const v = value.trim();
    setVerdict(!v ? 'empty' : v === task.answer ? 'correct' : 'incorrect');
  };

  return (
    <article className={styles.task}>
      <div className={styles.taskHead}>{task.label}</div>
      <div className={styles.taskBody}>Тело задачи · заглушка</div>

      {task.kind === 'dz' && (
        <div className={styles.answer}>
          <div className={styles.answerRow}>
            <input
              className={styles.input}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setVerdict(null);
              }}
              placeholder="Твой ответ"
              aria-label="Твой ответ"
            />
            <button type="button" className="btn btn-lg" onClick={check}>
              Ответить
            </button>
          </div>
          {verdict && (
            <p className={`${styles.verdict} ${styles[verdict]}`} role="status">
              {verdict === 'correct' ? 'Верно' : verdict === 'incorrect' ? 'Неверно' : 'Введите ответ'}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        className={styles.solToggle}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Скрыть решение' : 'Показать решение'}
      </button>

      {open && (
        <div className={styles.solution}>
          <button type="button" className={styles.tc}>
            → смотреть в видео с {jump}
          </button>
          <p className={styles.solText}>
            Здесь будет разбор этой задачи. Подробное тело и решение появятся позже, пока спека
            держит их заглушкой.
          </p>
          {task.kind === 'kr' && (
            <p className={styles.ansLine}>
              <span className={styles.ansCap}>Ответ:</span> {task.answer}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
