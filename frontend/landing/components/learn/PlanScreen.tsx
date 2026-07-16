'use client';

import { Fragment, useEffect, useState } from 'react';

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

import styles from './PlanScreen.module.css';

/**
 * Course-interior «План» — the start screen of the flagship course. Spec:
 * Confluence «Страница „План“ …». Owns two pieces of per-user state, both
 * persisted to localStorage: the target-score (селектор баллов) and the set of
 * completed numbers (галочки маршрута). Everything on the hero is derived live
 * from those: the four figures (Номера/КР/ДЗ/Python), the readiness gauge, and
 * the exam countdown. Mock data lives in lib/plan-data.
 */
export function PlanScreen({ courseId }: { courseId: string }) {
  const scoreKey = `sfc:plan:${courseId}:score`;
  const doneKey = `sfc:plan:${courseId}:done`;

  // First render (and SSR) uses defaults to avoid a hydration mismatch; the
  // persisted values load in an effect right after mount.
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

  const figures: { label: string; rec: number; you: number }[] = [
    { label: 'Номера', rec: rec.num, you: you.num },
    { label: 'КР', rec: rec.kr, you: you.kr },
    { label: 'ДЗ', rec: rec.dz, you: you.dz },
    { label: 'Python', rec: rec.py, you: you.py },
  ];

  return (
    <div className={styles.page}>
      {/* ───────── Хиро: балл + готовность + объём + таймер ───────── */}
      <section className={styles.hero} aria-label="План курса">
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroLeft}>
            <div className={styles.heading}>
              <span className={styles.eyebrow}>Курс под ключ · ЕГЭ, информатика</span>
              <h1 className={styles.title}>План</h1>
            </div>

            <Countdown />

            <div className={styles.scoresGroup}>
              <span className={styles.groupLabel}>Целевой балл</span>
              <div className={styles.scores} role="group" aria-label="Целевой балл">
                {SCORES.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    className={`${styles.scoreBlock}${o.value === score ? ` ${styles.scoreBlockOn}` : ''}`}
                    aria-pressed={o.value === score}
                    onClick={() => pickScore(o.value)}
                  >
                    <span className={styles.scoreNum}>{o.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.gaugeWrap}>
              <Gauge pct={pct} />
            </div>
            <div className={styles.figures} aria-live="polite">
              {figures.map((f) => (
                <FigureRow key={f.label} label={f.label} you={f.you} rec={f.rec} />
              ))}
            </div>
          </div>
        </div>

        <a className={styles.scrollHint} href="#roadmap" aria-label="К маршруту">
          <span className={styles.scrollArrow} aria-hidden="true" />
        </a>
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
            Мягкие ориентиры под этот балл: повторения {soft.repeats}, варианты {soft.variants}. КР и
            ДЗ не привязаны к номерам один к одному, номер это контейнер, внутри разное количество
            работ.
          </p>
        </section>
      </div>
    </div>
  );
}

/* Полукруговой gauge готовности. Дуга заполняется через stroke-dashoffset
 * (pathLength=100), поэтому анимируется при загрузке и смене балла. Glow-точка
 * на кончике считается по углу. */
function Gauge({ pct }: { pct: number }) {
  const R = 82;
  const cx = 100;
  const cy = 100;
  const f = Math.max(0, Math.min(1, pct / 100));

  return (
    <div className={styles.gauge}>
      <svg
        className={styles.gaugeSvg}
        viewBox="0 0 200 200"
        role="img"
        aria-label={`Готовность ${pct} процентов`}
      >
        <circle className={styles.gaugeTrack} cx={cx} cy={cy} r={R} />
        <circle
          className={styles.gaugeValue}
          cx={cx}
          cy={cy}
          r={R}
          pathLength={100}
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ strokeDashoffset: 100 - Math.round(f * 100) }}
        />
      </svg>
      <div className={styles.gaugeCenter}>
        <span className={styles.gaugePct}>
          {pct}
          <span className={styles.gaugeSign}>%</span>
        </span>
        <span className={styles.gaugeCap}>готовность</span>
      </div>
    </div>
  );
}

function FigureRow({ label, you, rec }: { label: string; you: number; rec: number }) {
  const w = rec > 0 ? Math.min(100, Math.round((you / rec) * 100)) : 0;
  const full = rec > 0 && you >= rec;
  return (
    <div className={styles.figure}>
      <span className={styles.figLabel}>{label}</span>
      <div className={styles.figBar}>
        <div className={styles.figFill} style={{ width: `${w}%` }} />
      </div>
      <span className={styles.figVal}>
        <b>{you}</b>
        <span className={styles.figSep}>/</span>
        {rec}
        {full && <span className={styles.figDone} aria-hidden="true" />}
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

/* Отсчёт до экзамена для тёмного пульта: крупное число дней как центр внимания
 * плюс строка часы:минуты:секунды. Значение считается только на клиенте (после
 * mount), чтобы не разошлась гидрация; до этого показываем прочерк. */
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
  let hv = 0;
  let mv = 0;
  let sv = 0;
  if (diff !== null) {
    const t = Math.floor(diff / 1000);
    dv = Math.floor(t / 86400);
    hv = Math.floor((t % 86400) / 3600);
    mv = Math.floor((t % 3600) / 60);
    sv = t % 60;
  }

  const off = now === null;
  const clock: { label: string; text: string; live?: boolean }[] = [
    { label: 'часов', text: off ? '—' : pad(hv) },
    { label: 'минут', text: off ? '—' : pad(mv) },
    { label: 'секунд', text: off ? '—' : pad(sv), live: true },
  ];

  return (
    <div
      className={styles.cd}
      role="timer"
      aria-label={`До экзамена: ${dv} ${plural(dv, 'день', 'дня', 'дней')} ${hv} ${plural(hv, 'час', 'часа', 'часов')} ${mv} ${plural(mv, 'минута', 'минуты', 'минут')}`}
    >
      <div className={styles.cdHead}>
        <span className={styles.cdPulse} aria-hidden="true" />
        <span className={styles.cdTop}>До экзамена</span>
      </div>

      <div className={styles.cdDays}>
        <span className={styles.cdDaysNum}>{off ? '—' : dv}</span>
        <span className={styles.cdDaysLabel}>{plural(dv, 'день', 'дня', 'дней')} до экзамена</span>
      </div>

      <div className={styles.cdClock}>
        {clock.map((c, i) => (
          <Fragment key={c.label}>
            {i > 0 && (
              <span className={styles.cdColon} aria-hidden="true">
                :
              </span>
            )}
            <div className={styles.cdUnit}>
              <span className={`${styles.cdUnitNum}${c.live ? ` ${styles.cdLive}` : ''}`}>
                {c.text}
              </span>
              <span className={styles.cdUnitLabel}>{c.label}</span>
            </div>
          </Fragment>
        ))}
      </div>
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
