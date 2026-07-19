'use client';

import { useEffect, useState } from 'react';

import {
  DEFAULT_SCORE,
  doneTotals,
  krDz,
  routeNumbers,
  routeTotals,
  SCORES,
  SOFT,
  STAGES,
  type Score,
} from '@/lib/plan-data';

import { ReadinessGauge } from './PlanArt';
import styles from './PlanScreen.module.css';

/**
 * Ширина одной засечки линейки считается от ЭТОГО числа, а не от максимума
 * текущего балла. Это самый большой ряд на самом полном маршруте (КР на 95+).
 * Благодаря фиксированной базе при переключении балла засечки остаются одного
 * размера, меняется только их количество (на низких баллах ряд короче).
 */
const RULER_MAX = (() => {
  const top = SCORES[SCORES.length - 1].value;
  const t = routeTotals(top);
  return Math.max(t.num, t.kr, t.dz, t.py);
})();

/**
 * Course-interior «План» — стартовый экран флагманского курса. Хиро открытой
 * композицией, без карточек: сверху во всю ширину тумблер целевого балла (ось),
 * снизу слева кольцо готовности (100 палочек, процент в центре), справа линейка
 * объёма.
 *
 * Владеет двумя кусками пер-юзер-состояния, оба в localStorage: целевой балл и
 * множество пройденных номеров (галочки маршрута ниже хиро). Готовность и линейка
 * считаются из них живьём. Мок-данные в lib/plan-data.
 */
export function PlanScreen({ courseId }: { courseId: string }) {
  const scoreKey = `sfc:plan:${courseId}:score`;
  const doneKey = `sfc:plan:${courseId}:done`;

  // Первый рендер (и SSR) на дефолтах, чтобы не разошлась гидрация; сохранённые
  // значения подгружаются в эффекте сразу после mount.
  const [score, setScore] = useState<Score>(DEFAULT_SCORE);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(scoreKey);
      if (s && SCORES.some((o) => o.value === s)) setScore(s as Score);
      const d = localStorage.getItem(doneKey);
      if (d) setDone(new Set(JSON.parse(d) as number[]));
    } catch {
      /* private mode / bad JSON — fall back to defaults */
    }
    setReady(true);
  }, [scoreKey, doneKey]);

  const pickScore = (s: Score) => {
    setScore(s);
    try {
      localStorage.setItem(scoreKey, s);
    } catch {
      /* ignore */
    }
  };

  const toggle = (n: number) => {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      try {
        localStorage.setItem(doneKey, JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const rec = routeTotals(score);
  const you = doneTotals(score, done);
  const route = new Set(routeNumbers(score));
  const soft = SOFT[score];

  const recTotal = rec.num + rec.kr + rec.dz + rec.py;
  const youTotal = you.num + you.kr + you.dz + you.py;
  const pct = recTotal > 0 ? Math.round((youTotal / recTotal) * 100) : 0;

  const figures: { label: string; you: number; rec: number }[] = [
    { label: 'Номера', you: you.num, rec: rec.num },
    { label: 'КР', you: you.kr, rec: rec.kr },
    { label: 'ДЗ', you: you.dz, rec: rec.dz },
    { label: 'Python', you: you.py, rec: rec.py },
  ];

  return (
    <div className={styles.page}>
      {/* ───────── Хиро ───────── */}
      <section className={styles.hero} aria-label="План курса">
        <div className={`container ${styles.heroInner}`}>
          {/* Целевой балл — тумблер-ось во всю ширину */}
          <div>
            <span className={styles.lbl}>Целевой балл</span>
            <ScoreAxis value={score} onPick={pickScore} />
          </div>

          {/* Снизу: слева кольцо готовности, справа линейка объёма */}
          <div className={styles.readRow}>
            <div className={styles.readReady}>
              <span className={styles.lbl}>Готовность</span>
              <div className={styles.ring}>
                <div className={styles.ringArt}>
                  <ReadinessGauge pct={pct} />
                </div>
                <div className={styles.ringCenter} aria-live="polite">
                  <span className={styles.ringNum}>
                    {pct}
                    <span className={styles.ringPc}>%</span>
                  </span>
                  <span className={styles.ringNote}>на {score}+</span>
                </div>
              </div>
            </div>

            <div className={styles.readVol}>
              <span className={styles.lbl}>Объём маршрута</span>
              <div className={styles.ruler} aria-live="polite" aria-busy={!ready}>
                {figures.map((f) => (
                  <Metric key={f.label} label={f.label} you={f.you} rec={f.rec} max={RULER_MAX} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Ниже хиро: маршрут ───────── */}
      <div className="container">
        <section id="roadmap" className={styles.block} aria-label="Маршрут">
          <h2 className={styles.h2}>Маршрут</h2>
          <div className={styles.roadmap} aria-busy={!ready}>
            {STAGES.map((stage) => {
              const nums = stage.numbers.filter((n) => route.has(n));
              if (nums.length === 0) return null;
              return (
                <div key={stage.title} className={styles.stage}>
                  <div className={styles.stageTitle}>{stage.title}</div>
                  <div className={styles.numbers}>
                    {nums.map((n) => (
                      <NumberItem
                        key={n}
                        courseId={courseId}
                        n={n}
                        checked={done.has(n)}
                        onToggle={() => toggle(n)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <p className={styles.note}>
            Мягкие ориентиры под этот балл: повторения {soft.repeats}, варианты {soft.variants}. КР
            и ДЗ не привязаны к номерам один к одному, номер это контейнер, внутри разное количество
            работ.
          </p>
        </section>
      </div>
    </div>
  );
}

/* Целевой балл как ползунок по оси: тонкая прямая с четырьмя точками (65..95),
 * слева 65+, справа 95+. Тянешь — бегунок едет НЕПРЕРЫВНО за пальцем (range со
 * мелким шагом), отпустил — прилипает к ближайшей точке; балл вживую = ближайшая
 * точка. Клик по треку ставит бегунок под курсор, стрелки/Home/End двигают по
 * точкам. По ширине ось совпадает с линейкой объёма ниже. */
function ScoreAxis({ value, onPick }: { value: Score; onPick: (s: Score) => void }) {
  const last = SCORES.length - 1;
  const valueIdx = Math.max(
    0,
    SCORES.findIndex((o) => o.value === value),
  );
  // pos — непрерывная позиция бегунка (0..last). Пока не тянем, держим её ровно
  // на выбранной точке (в т.ч. после загрузки сохранённого балла и после
  // «прилипания» на отпускании).
  const [pos, setPos] = useState(valueIdx);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    if (!dragging) setPos(valueIdx);
  }, [valueIdx, dragging]);

  const nearest = Math.round(pos);
  const commit = (i: number) => {
    if (SCORES[i].value !== value) onPick(SCORES[i].value);
  };

  return (
    <div className={`${styles.axis}${dragging ? ` ${styles.dragging}` : ''}`}>
      <div className={styles.axisLine} aria-hidden="true" />
      <div
        className={styles.axisFill}
        aria-hidden="true"
        style={{ width: `calc((100% - 12px) * ${pos} / ${last})` }}
      />
      <div className={styles.axisStops} aria-hidden="true">
        {SCORES.map((o, i) => (
          <span
            key={o.value}
            className={`${styles.stop}${i === nearest ? ` ${styles.stopOn}` : ''}`}
          >
            <span className={styles.dot} />
            <span className={styles.val}>{o.label}</span>
          </span>
        ))}
      </div>
      <input
        type="range"
        className={styles.range}
        min={0}
        max={last}
        step={0.001}
        value={pos}
        onChange={(e) => {
          const v = Number(e.target.value);
          setDragging(true);
          setPos(v);
          commit(Math.round(v));
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onBlur={() => setDragging(false)}
        onKeyDown={(e) => {
          const cur = Math.round(pos);
          let next = cur;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(0, cur - 1);
          else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(last, cur + 1);
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = last;
          else return;
          e.preventDefault();
          setDragging(false);
          commit(next);
        }}
        aria-label="Целевой балл"
        aria-valuetext={`${SCORES[nearest].value}+`}
      />
      <span
        className={styles.thumb}
        aria-hidden="true"
        style={{ left: `calc(6px + (100% - 12px) * ${pos} / ${last})` }}
      />
    </div>
  );
}

/* Линейка объёма: каждая работа это засечка. Ширина засечки ОДНА на все метрики
 * (единый max по строкам), поэтому строка КР длиннее строки Номера ровно во
 * столько раз, во сколько там больше работы. Нормировать каждую строку на свой
 * максимум нельзя: тогда все станут одной длины и объём исчезнет. */
function Metric({
  label,
  you,
  rec,
  max,
}: {
  label: string;
  you: number;
  rec: number;
  max: number;
}) {
  // Высота задаётся в CSS (.metricBar svg), а не пропорцией: preserveAspectRatio
  // "none" развязывает высоту от ширины строки, иначе тянущийся на всю ширину
  // SVG раздувает засечки по вертикали. h/shortH — внутренние единицы viewBox.
  const unit = 4.4;
  const tick = 2.2;
  const h = 10;
  const shortH = 6;
  const rx = 0.7;
  const bars: JSX.Element[] = [];
  for (let i = 0; i < rec; i += 1) {
    const done = i < you;
    bars.push(
      <rect
        key={i}
        x={+(i * unit).toFixed(1)}
        y={done ? 0 : (h - shortH) / 2}
        width={tick}
        height={done ? h : shortH}
        rx={rx}
        fill="#2f5a43"
        fillOpacity={done ? 0.92 : 0.2}
      />,
    );
  }
  return (
    <div className={styles.metric}>
      <span className={styles.metricLabel}>{label}</span>
      <div className={styles.metricBar}>
        <svg
          viewBox={`0 0 ${(max * unit).toFixed(1)} ${h}`}
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          {bars}
        </svg>
      </div>
      <span className={styles.metricValue}>
        <b>{you}</b>
        <span className={styles.metricValueRec}>/{rec}</span>
        <span className="sr-only">
          {label}: сделано {you} из {rec}
        </span>
      </span>
    </div>
  );
}

function NumberItem({
  courseId,
  n,
  checked,
  onToggle,
}: {
  courseId: string;
  n: number;
  checked: boolean;
  onToggle: () => void;
}) {
  const { kr, dz } = krDz(n);
  // Грани КР/ДЗ ведут в раздел «Номера» (страница номера — отдельная задача;
  // прямой переход на конкретную грань уточняется в спеке).
  const numbersHref = `/learn/${courseId}/numbers`;
  return (
    <div className={`${styles.item}${checked ? ` ${styles.itemDone}` : ''}`}>
      <span className={styles.itemN}>№{n}</span>
      <div className={styles.grani}>
        <a href={numbersHref} className={styles.gran}>
          КР<span className={styles.granCount}>{kr}</span>
        </a>
        <a href={numbersHref} className={styles.gran}>
          ДЗ<span className={styles.granCount}>{dz}</span>
        </a>
      </div>
      <label className={styles.check}>
        <input type="checkbox" checked={checked} onChange={onToggle} />
        <span className={styles.checkBox} aria-hidden="true" />
        <span className="sr-only">Отметить №{n} пройденным</span>
      </label>
    </div>
  );
}
