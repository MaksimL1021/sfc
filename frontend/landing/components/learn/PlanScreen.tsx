'use client';

import { useEffect, useState } from 'react';

import {
  DEFAULT_SCORE,
  doneTotals,
  EXAM_AT,
  krDz,
  routeNumbers,
  routeTotals,
  SCORES,
  SOFT,
  STAGES,
  type Score,
} from '@/lib/plan-data';

import { HilbertArt, SpiralArt, TreeArt } from './PlanArt';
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
 * Course-interior «План» — стартовый экран флагманского курса. Хиро собран как
 * «Бенто»: три плитки (целевой балл / до экзамена / готовность) и плитка «Объём»
 * с линейкой во всю ширину. У каждой плитки своя фоновая фигура из PlanArt.
 *
 * Владеет двумя кусками пер-юзер-состояния, оба в localStorage: целевой балл и
 * множество пройденных номеров (галочки маршрута ниже хиро). Всё на хиро
 * считается из них живьём: линейка объёма, готовность, а также таймер до
 * экзамена. Мок-данные в lib/plan-data.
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
  const scoreIndex = SCORES.findIndex((o) => o.value === score);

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
      {/* ───────── Хиро: бенто ───────── */}
      <section className={styles.hero} aria-label="План курса">
        <div className={`container ${styles.heroInner}`}>
          <span className={styles.eyebrow}>Курс под ключ, ЕГЭ информатика</span>

          <div className={styles.bento}>
            {/* Целевой балл */}
            <section className={`${styles.tile} ${styles.tile2}`} aria-label="Целевой балл">
              <span className={styles.tileEyebrow}>Целевой балл</span>
              <div className={`${styles.tileArt} ${styles.tileArtTree}`}>
                <TreeArt pick={scoreIndex < 0 ? 0 : scoreIndex} />
              </div>
              <div className={styles.scores} role="group" aria-label="Целевой балл">
                {SCORES.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    className={`${styles.score}${o.value === score ? ` ${styles.scoreOn}` : ''}`}
                    aria-pressed={o.value === score}
                    onClick={() => pickScore(o.value)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </section>

            {/* До экзамена */}
            <section className={`${styles.tile} ${styles.tile2}`} aria-label="До экзамена">
              <span className={styles.tileEyebrow}>До экзамена</span>
              <Countdown />
            </section>

            {/* Готовность */}
            <section className={`${styles.tile} ${styles.tile2}`} aria-label="Готовность">
              <span className={styles.tileEyebrow}>Готовность</span>
              <div className={`${styles.tileArt} ${styles.tileArtHilbert}`}>
                <HilbertArt ratio={pct / 100} />
              </div>
              <div className={styles.tileBig} aria-live="polite">
                {pct}
                <span className={styles.tileBigSign}>%</span>
              </div>
              <div className={styles.tileSub}>на {score}+</div>
            </section>

            {/* Объём маршрута — линейка во всю ширину */}
            <section className={`${styles.tile} ${styles.tile6}`} aria-label="Объём маршрута">
              <span className={styles.tileEyebrow}>Объём маршрута</span>
              <div className={styles.ruler} aria-live="polite" aria-busy={!ready}>
                {figures.map((f) => (
                  <Metric key={f.label} label={f.label} you={f.you} rec={f.rec} max={RULER_MAX} />
                ))}
              </div>
            </section>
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

/* Русское склонение по числу: 1 день, 2-4 дня, 5-20 дней. Учитывает «-надцать»
 * (11-14 → дней) и старшие разряды (21 день, 22 дня, 25 дней). */
function plural(n: number, one: string, few: string, many: string): string {
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

/* Плитка «До экзамена»: крупное число дней + спираль года на фоне + строка
 * ч:мин:сек. Значение считается только на клиенте (после mount), чтобы не
 * разошлась гидрация; до этого показываем прочерк и статичную спираль. */
function Countdown() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const target = new Date(EXAM_AT).getTime();
  const diff = now === null ? null : Math.max(0, target - now);
  const pad = (x: number) => String(x).padStart(2, '0');

  let dv = 0;
  let clock = '—';
  if (diff !== null) {
    const t = Math.floor(diff / 1000);
    dv = Math.floor(t / 86400);
    clock = `${pad(Math.floor((t % 86400) / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(
      t % 60,
    )}`;
  }
  // Доля пройденного года для спирали (365 дней до экзамена = внешний край).
  const elapsed = now === null ? 0 : Math.max(0, Math.min(1, (365 - dv) / 365));

  return (
    <>
      <div className={`${styles.tileArt} ${styles.tileArtSpiral}`}>
        <SpiralArt elapsed={elapsed} />
      </div>
      <div
        className={styles.tileBig}
        role="timer"
        aria-label={
          now === null ? 'До экзамена' : `До экзамена ${dv} ${plural(dv, 'день', 'дня', 'дней')}`
        }
      >
        {now === null ? '—' : dv}
      </div>
      <div className={styles.tileSub}>{plural(dv, 'день', 'дня', 'дней')}</div>
      <div className={styles.tileClock}>{clock}</div>
    </>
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
