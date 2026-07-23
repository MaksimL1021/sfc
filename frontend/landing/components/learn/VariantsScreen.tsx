'use client';

import { useSolvedVariants } from '@/lib/use-solved-variants';

import styles from './VariantsScreen.module.css';

/**
 * Course-interior «Варианты» — a link-only витрина. Каждая карточка ведёт на
 * внешний сайт (стрелка), а слева у неё галочка «решено»: ученик сам отмечает,
 * что вариант уже прорешал (localStorage по курсу, см. use-solved-variants).
 * Галочка — отдельная кнопка поверх карточки, поэтому не открывает ссылку.
 * Разделы строятся по полю `group`: у официальных и Яндекса это категория, у
 * авторских — имя автора. Ссылки пока заглушки «#».
 */

type Variant = {
  /** Стабильный ключ для отметки «решено». */
  id: string;
  /** Заголовок раздела: категория либо имя автора. */
  group: string;
  title: string;
  href: string;
};

/** Единственный источник данных. Ссылки заглушки — проставлю реальные позже. */
const VARIANTS: Variant[] = [
  { id: 'demo-2027', group: 'Официальные варианты', title: 'Демоверсия 2027', href: '#' },
  { id: 'dosrok-2026', group: 'Официальные варианты', title: 'Досрочная волна 2026', href: '#' },
  { id: 'egkr-13-12-26', group: 'Официальные варианты', title: 'ЕГКР 13.12.26', href: '#' },
  { id: 'aprob-04-03-27', group: 'Официальные варианты', title: 'Апробация 04.03.27', href: '#' },
  { id: 'statgrad-01-10-26', group: 'Официальные варианты', title: 'Пробник СтатГрад 01.10.26', href: '#' },
  { id: 'osnova-2026', group: 'Официальные варианты', title: 'Основная волна 2026', href: '#' },

  { id: 'yandex-1', group: 'Варианты от Яндекса', title: 'Тренировочный вариант 1', href: '#' },
  { id: 'yandex-2', group: 'Варианты от Яндекса', title: 'Тренировочный вариант 2', href: '#' },
  { id: 'yandex-3', group: 'Варианты от Яндекса', title: 'Тренировочный вариант 3', href: '#' },
  { id: 'yandex-final', group: 'Варианты от Яндекса', title: 'Итоговый прогон', href: '#' },

  { id: 'lashin-1', group: 'В. Лашин и К. Иглина', title: 'Вариант 1', href: '#' },
  { id: 'lashin-2', group: 'В. Лашин и К. Иглина', title: 'Вариант 2', href: '#' },
  { id: 'lashin-3', group: 'В. Лашин и К. Иглина', title: 'Вариант 3', href: '#' },

  { id: 'kabanov-1', group: 'А. Кабанов', title: 'Сборник, часть 1', href: '#' },
  { id: 'kabanov-2', group: 'А. Кабанов', title: 'Сборник, часть 2', href: '#' },
];

/** Уникальные группы в порядке появления — это и есть порядок разделов. */
const GROUPS = VARIANTS.reduce<string[]>((acc, v) => {
  if (!acc.includes(v.group)) acc.push(v.group);
  return acc;
}, []);

export function VariantsScreen({ courseId }: { courseId: string }) {
  const { solved, toggle } = useSolvedVariants(courseId);

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.hero}>
          <p className={styles.kicker}>ВАРИАНТЫ ЕГЭ</p>
          <h1 className={styles.title}>
            Учебный год
            <span className={styles.year}>2026 / 2027</span>
          </h1>
          <div className={styles.stats}>
            <Stat n={VARIANTS.length} label="вариантов" />
            <Stat n={GROUPS.length} label="источника" />
            <Stat n={19} label="заданий в варианте" />
          </div>
        </header>

        {GROUPS.map((group) => {
          const items = VARIANTS.filter((v) => v.group === group);
          return (
            <section key={group} className={styles.section}>
              <div className={styles.secHead}>
                <h2 className={styles.secTitle}>{group}</h2>
                <span className={styles.secLine} aria-hidden="true" />
                <span className={styles.secCount}>{items.length}</span>
              </div>
              <ul className={styles.grid}>
                {items.map((v) => (
                  <li key={v.id}>
                    <VariantCard variant={v} done={solved.has(v.id)} onToggle={toggle} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function VariantCard({
  variant,
  done,
  onToggle,
}: {
  variant: Variant;
  done: boolean;
  onToggle: (id: string) => void;
}) {
  const cls = [styles.card, done ? styles.done : ''].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <span className={styles.bar} aria-hidden="true" />
      <button
        type="button"
        className={styles.check}
        aria-pressed={done}
        aria-label={
          done ? `Снять отметку «решено» с «${variant.title}»` : `Отметить «${variant.title}» решённым`
        }
        onClick={() => onToggle(variant.id)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.5 L10 17 L19 6.5" />
        </svg>
      </button>
      <a className={styles.face} href={variant.href} target="_blank" rel="noopener noreferrer">
        <ArrowUpRight />
        <span className={styles.name}>{variant.title}</span>
        <span className="sr-only"> (откроется в новой вкладке)</span>
      </a>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statNum}>{n}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

function ArrowUpRight() {
  return (
    <svg
      className={styles.arrow}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="7" y1="17" x2="17" y2="7" />
      <polyline points="7 7 17 7 17 17" />
    </svg>
  );
}
