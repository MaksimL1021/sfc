import { type BuyState, type Course, type CourseDetail } from '@/lib/courses';

import { DotArc } from './accents';
import styles from './CourseHero.module.css';

interface CourseHeroProps {
  course: Course;
  detail: CourseDetail;
  state: BuyState;
}

export function CourseHero({ course, detail, state }: CourseHeroProps) {
  const statusText =
    state === 'owner'
      ? `Доступ до ${course.accessUntil}`
      : state === 'soon'
        ? 'Скоро'
        : 'В продаже';

  return (
    <section className={styles.hero}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.col}>
            <h1 className={styles.title}>{course.title}</h1>
            <p className={styles.lead}>{detail.lead ?? course.desc}</p>
            <div className={styles.meta}>
              <span className={`${styles.status} ${state === 'soon' ? styles.statusMuted : ''}`}>
                {statusText}
              </span>
            </div>
          </div>

          <div className={styles.artCol}>
            <DotArc pattern={course.pattern} className={styles.art} />
          </div>
        </div>
      </div>
    </section>
  );
}
