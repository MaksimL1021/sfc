import { type Course, type CourseDetail } from '@/lib/courses';

import { DotArc } from './accents';
import styles from './CourseHero.module.css';

interface CourseHeroProps {
  course: Course;
  detail: CourseDetail;
}

export function CourseHero({ course, detail }: CourseHeroProps) {
  return (
    <section className={styles.hero}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.col}>
            <h1 className={styles.title}>{course.title}</h1>
            <p className={styles.lead}>{detail.lead ?? course.desc}</p>
          </div>

          <div className={styles.artCol}>
            <DotArc pattern={course.pattern} className={styles.art} />
          </div>
        </div>
      </div>
    </section>
  );
}
