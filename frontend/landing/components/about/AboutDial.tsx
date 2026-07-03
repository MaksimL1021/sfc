'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { ABOUT } from './aboutData';
import styles from './AboutDial.module.css';

/* Геометрия «условного полукруга»: хаб слева, спицы веером вправо к заголовкам
   на дуге. Один источник углов и радиусов и для SVG-проводов, и для HTML-меток
   (проценты контейнера; под preserveAspectRatio="none" совпадают попиксельно). */
const HUB = { x: 44, y: 50 };
const RX = 42;
const RY = 41;
const ANGLES = [58, 29, 0, -29, -58]; // сверху вниз
const point = (deg: number) => {
  const r = (deg * Math.PI) / 180;
  return { x: HUB.x + RX * Math.cos(r), y: HUB.y - RY * Math.sin(r) };
};
const POINTS = ANGLES.map(point);

interface Topic {
  key: string;
  label: string;
  title: string;
  text: string;
  viz: ReactNode;
}

/* ----- визуалы тем (в фирменном стиле: 1px-линии, green/graphite, дизер) ----- */

function RingViz() {
  const R = 46;
  const C = 2 * Math.PI * R;
  return (
    <div className={styles.ringWrap}>
      <svg viewBox="0 0 120 120" className={styles.ring} aria-hidden="true">
        <circle cx="60" cy="60" r={R} className={styles.ringTrack} />
        <circle
          cx="60"
          cy="60"
          r={R}
          className={styles.ringFill}
          style={{ strokeDasharray: C } as CSSProperties}
        />
      </svg>
      <div className={styles.ringNum}>100</div>
    </div>
  );
}

function BarsViz() {
  const rows = [
    { label: 'Мои ученики', value: ABOUT.avgStudents, tone: styles.barMine },
    { label: 'По стране', value: ABOUT.avgCountry, tone: styles.barCountry },
  ];
  return (
    <div className={styles.bars}>
      {rows.map((row, i) => (
        <div key={row.label} className={styles.barRow}>
          <span className={styles.barLabel}>{row.label}</span>
          <span className={styles.barTrack}>
            <span
              className={`${styles.barFill} ${row.tone}`}
              style={{ width: `${row.value}%`, animationDelay: `${0.1 + i * 0.12}s` }}
            />
          </span>
          <b className={styles.barVal}>{row.value}</b>
        </div>
      ))}
      <span className={styles.barTick}>мой балл: {ABOUT.myScore}</span>
    </div>
  );
}

function DotsViz() {
  // Дизер-сетка: «ученик за учеником». Несколько блёклых = ещё в пути.
  const dots = Array.from({ length: 18 }, (_, i) => i);
  const faded = new Set([3, 9, 14]);
  return (
    <div className={styles.dotsWrap}>
      <div className={styles.dots} aria-hidden="true">
        {dots.map((i) => (
          <span
            key={i}
            className={`${styles.dot} ${faded.has(i) ? styles.dotFaded : ''}`}
            style={{ animationDelay: `${i * 0.03}s` }}
          />
        ))}
      </div>
      <p className={styles.vizNote}>от нуля до баллов, ученик за учеником</p>
    </div>
  );
}

function GrowthViz() {
  const heights = [38, 62, 100];
  const caps = ['алгоритмы', 'код', 'математика'];
  return (
    <div className={styles.growth}>
      <div className={styles.growthBars} aria-hidden="true">
        {heights.map((h, i) => (
          <span
            key={caps[i]}
            className={styles.growthBar}
            style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }}
          />
        ))}
      </div>
      <div className={styles.growthCaps}>
        {caps.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
    </div>
  );
}

function TimelineViz() {
  return (
    <div className={styles.timeline} aria-hidden="true">
      <div className={styles.tlBig}>100 лет*</div>
      <div className={styles.tlTrack}>
        <span className={styles.tlSolid} />
        <span className={styles.tlDashed} />
        <span className={styles.tlPin} />
        <span className={styles.tlNow}>сейчас</span>
      </div>
    </div>
  );
}

const TOPICS: Topic[] = [
  {
    key: 'repetitor',
    label: 'Стобалльный репетитор',
    title: 'Стобалльный репетитор',
    text: 'Не просто сдал сам. Довожу до результата других: разбираю, объясняю и доучиваю до автоматизма.',
    viz: <DotsViz />,
  },
  {
    key: 'hundred',
    label: '100 на ЕГЭ',
    title: 'Сдал ЕГЭ на 100',
    text: 'Максимум по информатике. Знаю экзамен изнутри: структуру, критерии и места, где обычно теряют баллы.',
    viz: <RingViz />,
  },
  {
    key: 'results',
    label: `Ученики: ${ABOUT.avgStudents}`,
    title: `Средний балл учеников: ${ABOUT.avgStudents}`,
    text: `Против ${ABOUT.avgCountry} в среднем по стране. Готовлю так, что сильные повторяют мою сотню.`,
    viz: <BarsViz />,
  },
  {
    key: 'vuz',
    label: 'Учусь в вузе',
    title: 'Студент IT-направления',
    text: 'Каждый день внутри предмета: алгоритмы, код и задачи. Преподаю то, чем живу, а не пересказываю методичку.',
    viz: <GrowthViz />,
  },
  {
    key: 'experience',
    label: 'Опыт: 100 лет',
    title: 'Опыт: 100 лет*',
    text: '*Если мерить решёнными задачами, а не календарём. В годах скромнее, в задачах вряд ли кто рядом.',
    viz: <TimelineViz />,
  },
];

const DEFAULT = TOPICS.findIndex((t) => t.key === 'results');

/**
 * Интерактивный «полукруг» страницы «О себе»: слева фотография, справа веер
 * заголовков на дуге. Наведение или фокус на заголовке подсвечивает спицу и
 * выводит в центр текст (выезжает) и визуал темы (график/картинка). Управляется
 * с клавиатуры (Tab по кнопкам, фокус раскрывает панель); на узких экранах веер
 * превращается в список с панелью под ним. Уважает prefers-reduced-motion.
 */
export function AboutDial() {
  const [active, setActive] = useState(DEFAULT);
  const topic = TOPICS[active];

  return (
    <section className={styles.section}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.head}>
          <div>
            <h1 className={styles.intro}>
              Привет, я <span className={styles.introName}>{ABOUT.name}</span>.
            </h1>
            <p className={styles.introSub}>Выбирай заголовок, чтобы узнать подробнее.</p>
          </div>
          <Link href="/courses" className={`btn btn-outline btn-sm ${styles.cta}`}>
            Смотреть курсы
          </Link>
        </div>

        <div className={styles.grid}>
          <div className={styles.photoCol}>
            <div className={styles.photoStage}>
              <span className={styles.accentRing} aria-hidden="true" />
              <span className={styles.accentSquare} aria-hidden="true" />
              <div className={styles.frame}>
                {/* SVG-заглушку оптимизатор Next не пропускает; для будущего .jpg
                    оптимизация включится сама. Замени ABOUT.photo на свой снимок. */}
                <Image
                  src={ABOUT.photo}
                  alt={`${ABOUT.name}, преподаватель информатики`}
                  fill
                  sizes="(max-width: 920px) 260px, 440px"
                  priority
                  unoptimized={ABOUT.photo.endsWith('.svg')}
                  className={styles.photo}
                />
              </div>
            </div>
          </div>

          <div className={styles.dialCol} onMouseLeave={() => setActive(DEFAULT)}>
            <svg
              className={styles.wires}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className={styles.arc}
                d={`M ${POINTS[0].x} ${POINTS[0].y} A ${RX} ${RY} 0 0 1 ${POINTS[4].x} ${POINTS[4].y}`}
                vectorEffect="non-scaling-stroke"
              />
              {POINTS.map((p, i) => (
                <path
                  key={TOPICS[i].key}
                  className={`${styles.spoke} ${i === active ? styles.spokeOn : ''}`}
                  d={`M ${HUB.x} ${HUB.y} L ${p.x} ${p.y}`}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            <ul className={styles.labels}>
              {TOPICS.map((t, i) => (
                <li
                  key={t.key}
                  className={styles.labelSlot}
                  style={
                    { ['--lx']: `${POINTS[i].x}%`, ['--ly']: `${POINTS[i].y}%` } as CSSProperties
                  }
                >
                  <button
                    type="button"
                    className={`${styles.label} ${i === active ? styles.labelOn : ''}`}
                    aria-pressed={i === active}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                  >
                    <span className={styles.labelDot} aria-hidden="true" />
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>

            <div className={styles.stage} aria-live="polite">
              <div className={styles.stageInner} key={topic.key}>
                <h2 className={styles.stageTitle}>{topic.title}</h2>
                <p className={styles.stageText}>{topic.text}</p>
                <div className={styles.stageViz}>{topic.viz}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
