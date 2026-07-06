import { MathArt } from '@/components/common/MathArt';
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
            {/* Геом-акценты по курсам: «Вторая часть» — фрактал Серпинского (тянется
                по высоте текста), интенсив — конечные поля; остальные — общий DotArc. */}
            {course.id === 'ege-part2-2027' ? (
              <MathArt kind="fractal" className={`${styles.art} ${styles.artFractal}`} />
            ) : course.id === 'ege-intensive-2027' ? (
              <MathArt kind="field" className={styles.art} />
            ) : (
              <DotArc pattern={course.pattern} className={styles.art} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
