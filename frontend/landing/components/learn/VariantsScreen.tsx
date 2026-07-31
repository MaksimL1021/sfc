'use client';

import Link from 'next/link';

import { useSolvedVariants } from '@/lib/use-solved-variants';
import { VARIANT_YEARS, type Variant } from '@/lib/variants-data';

import styles from './VariantsScreen.module.css';

/**
 * Раздел курса «Варианты» — витрина по учебным годам. Год открывается зелёной
 * плитой с его подписью, дальше идут разделы (категория либо автор), а в них
 * плитки вариантов. Всё берётся из `VARIANT_YEARS`: экран ничего не знает ни
 * про категории, ни про авторов, ни про число лет.
 *
 * У каждой плитки справа галочка «решено»: ученик сам отмечает, что вариант уже
 * прорешал (localStorage по курсу, см. use-solved-variants). Галочка — отдельная
 * кнопка поверх плитки, поэтому не открывает ссылку.
 *
 * Плитка ведёт на нашу страницу варианта: там разбор, если он снят, и пунктирная
 * заглушка, если нет. Сам вариант в обоих случаях решается на источнике по
 * ссылке внутри.
 */
export function VariantsScreen({ courseId }: { courseId: string }) {
  const { solved, toggle } = useSolvedVariants(courseId);

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className="sr-only">Варианты</h1>
        {VARIANT_YEARS.map((y) => (
          <section key={y.year} className={styles.yearBlock}>
            <header className={styles.hero}>
              <h2 className={styles.title}>
                Учебный год
                <span className={styles.year}>{y.year}</span>
              </h2>
            </header>

            {y.sections.map((s) => (
              <section key={s.title} className={styles.section}>
                <div className={styles.secHead}>
                  <h3 className={styles.secTitle}>{s.title}</h3>
                  <span className={styles.secLine} aria-hidden="true" />
                  <span className={styles.secCount}>{s.items.length}</span>
                </div>
                <ul className={styles.grid}>
                  {s.items.map((v) => (
                    <li key={v.id}>
                      <VariantCard
                        courseId={courseId}
                        variant={v}
                        done={solved.has(v.id)}
                        onToggle={toggle}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

function VariantCard({
  courseId,
  variant,
  done,
  onToggle,
}: {
  courseId: string;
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
          done
            ? `Снять отметку «решено» с «${variant.name}»`
            : `Отметить «${variant.name}» решённым`
        }
        onClick={() => onToggle(variant.id)}
      >
        <svg className={styles.checkIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
      <Link className={styles.face} href={`/learn/${courseId}/variants/${variant.id}`}>
        <span className={styles.name}>{variant.name}</span>
      </Link>
    </div>
  );
}
