import Link from 'next/link';

import { Reveal } from '@/components/common/Reveal';
import { CourseArt } from '@/components/courses/CourseArt';
import { COURSES, formatPrice, type Course } from '@/lib/courses';

import styles from './Cta.module.css';

/** Curated teaser: a spread of distinct programmes (and patterns) to peek at;
 * the rest of the catalogue stays behind the "ещё N курсов" doorway. */
const FEATURED_IDS = ['ege-year-2027', 'python-basics', 'ege-part2-2027'];

/** Russian count plural: 1 курс · 2 курса · 5 курсов. */
function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function Cta() {
  const featured = FEATURED_IDS.map((id) => COURSES.find((course) => course.id === id)).filter(
    (course): course is Course => course !== undefined,
  );
  const rest = COURSES.length - featured.length;
  const minPrice = Math.min(...COURSES.map((course) => course.priceFull));

  return (
    <section className={styles.cta}>
      <Reveal className="container">
        <div className={styles.grid}>
          <div className={styles.pitch}>
            <h2 className={styles.title}>
              Осталось выбрать <span className={styles.accent}>курс</span>.
            </h2>
            <p className={styles.lead}>
              Все программы по информатике собраны в одном разделе. Сравните, что входит и сколько
              стоит, и выберите свой — спокойно, без давления.
            </p>
            <Link href="/courses" className="btn btn-primary btn-lg">
              Смотреть все курсы
            </Link>
            <p className={styles.meta}>
              {COURSES.length} {plural(COURSES.length, 'курс', 'курса', 'курсов')} · от{' '}
              {formatPrice(minPrice)}
            </p>
          </div>

          <Link href="/courses" className={styles.teaser} aria-label="Перейти в каталог курсов">
            <ul className={styles.list}>
              {featured.map((course) => (
                <li key={course.id} className={styles.row}>
                  <span className={styles.art}>
                    <CourseArt pattern={course.pattern} className={styles.rowArt} />
                  </span>
                  <span className={styles.rowText}>
                    <span className={styles.rowTitle}>{course.title}</span>
                    <span className={styles.rowMeta}>{formatPrice(course.priceFull)}</span>
                  </span>
                  <span className={styles.arrow} aria-hidden="true">
                    →
                  </span>
                </li>
              ))}
            </ul>
            <span className={styles.more}>
              и ещё {rest} {plural(rest, 'курс', 'курса', 'курсов')} в каталоге
              <span className={styles.arrow} aria-hidden="true">
                →
              </span>
            </span>
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
