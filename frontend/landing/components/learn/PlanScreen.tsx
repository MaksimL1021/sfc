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

import styles from './PlanScreen.module.css';

/**
 * Course-interior «План» — the start screen of the flagship course. Spec:
 * Confluence «Страница „План“ …». Owns two pieces of per-user state, both
 * persisted to localStorage: the target-score (переключатель баллов) and the
 * set of completed numbers (галочки роудмапа). Statistics are live — derived
 * from those, so ticking a number moves the counters. Mock data lives in
 * lib/plan-data; the real course service will feed this later.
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

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.head}>
          <h1 className={styles.title}>План</h1>
          <p className={styles.lead}>
            Ты зашёл, дальше по порядку. Ниже рекомендованный маршрут под твой балл и живая
            статистика: отмечаешь пройденное, счётчики двигаются сами.
          </p>
        </header>

        <BeforeYouStart />

        <section className={styles.block} aria-label="Целевой балл">
          <div className={styles.scoreRow}>
            <span className={styles.scoreLabel}>Целевой балл</span>
            <div className={styles.switcher} role="group" aria-label="Переключатель целевого балла">
              {SCORES.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className={`${styles.scoreBtn}${o.value === score ? ` ${styles.scoreBtnOn}` : ''}`}
                  aria-pressed={o.value === score}
                  onClick={() => pickScore(o.value)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3a. План — точные цели по маршруту (Рекомендуем vs У тебя). */}
        <section className={styles.block} aria-label="Статистика по плану">
          <div className={styles.stats}>
            <StatCard title="Номера" rec={rec.num} you={you.num} />
            <StatCard title="КР" rec={rec.kr} you={you.kr} />
            <StatCard title="ДЗ" rec={rec.dz} you={you.dz} />
          </div>
          <p className={styles.note}>
            КР и ДЗ не привязаны к номерам один к одному: номер это контейнер, внутри разное
            количество работ. Цели посчитаны по нашему рекомендованному маршруту, поэтому их
            больше, чем номеров.
          </p>

          {/* 3b. Фичи, у которых точной цели нет — только факт. */}
          <div className={styles.features}>
            <FeatureRow
              title="NEW, свежие задачи"
              hint="Появляются постоянно, цели нет. Решай по возможности, держит в тонусе."
              fact={0}
            />
            <FeatureRow
              title="Повторения"
              hint={`Чем больше прорешаешь, тем крепче держится материал. Мягкий ориентир: ${soft.repeats}.`}
              fact={0}
            />
            <FeatureRow
              title="Варианты"
              hint={`Финальная проверка себя на время, целиком как на экзамене. Мягкий ориентир: ${soft.variants}.`}
              fact={0}
            />
          </div>
        </section>

        {/* 4. Роудмап — только номера маршрута (варианты/повторения вне маршрута). */}
        <section className={styles.block} aria-label="Роудмап">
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
        </section>
      </div>
    </div>
  );
}

function BeforeYouStart() {
  const videos = [
    { title: 'Как устроен курс', hint: 'Обзор разделов и как всё связано' },
    { title: 'Как заниматься', hint: 'Ритм, маршрут и отметки прохождения' },
  ];
  return (
    <section className={styles.block} aria-label="Прежде чем начать">
      <h2 className={styles.h2}>Прежде чем начать</h2>
      <div className={styles.videos}>
        {videos.map((v) => (
          <details key={v.title} className={styles.video}>
            <summary className={styles.videoSummary}>
              <span className={styles.videoTitle}>{v.title}</span>
              <span className={styles.videoHint}>{v.hint}</span>
              <span className={styles.videoToggle} aria-hidden="true" />
            </summary>
            <div className={styles.videoBody}>
              <div className={styles.videoSlot} role="img" aria-label={`Видео: ${v.title}`}>
                Видео скоро
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

function StatCard({ title, rec, you }: { title: string; rec: number; you: number }) {
  return (
    <div className={styles.stat}>
      <div className={styles.statTitle}>{title}</div>
      <div className={styles.statBody}>
        <div className={styles.statSide}>
          <span className={styles.statCap}>Рекомендуем</span>
          <span className={styles.statRec}>{rec}</span>
        </div>
        <div className={`${styles.statSide} ${styles.statSideYou}`}>
          <span className={styles.statCap}>У тебя</span>
          <span className={styles.statYou}>{you}</span>
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ title, hint, fact }: { title: string; hint: string; fact: number }) {
  return (
    <div className={styles.feature}>
      <div className={styles.featureText}>
        <span className={styles.featureTitle}>{title}</span>
        <span className={styles.featureHint}>{hint}</span>
      </div>
      <div className={styles.featureFact}>
        <span className={styles.featureFactNum}>{fact}</span>
        <span className={styles.featureFactCap}>сделано</span>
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
