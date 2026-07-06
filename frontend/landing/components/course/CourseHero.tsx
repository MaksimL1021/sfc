import { MathArt } from '@/components/common/MathArt';
import { type Course, type CourseDetail } from '@/lib/courses';

import { DotArc, TaskCheckers } from './accents';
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
            {Array.isArray(detail.lead) ? (
              <ul className={styles.leadList}>
                {detail.lead.map((line) => (
                  <li key={line} className={styles.leadItem}>
                    {line}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.lead}>{detail.lead ?? course.desc}</p>
            )}
          </div>

          <div className={styles.artCol}>
            {/* Геом-акценты по курсам: «Вторая часть» — шахматка 24–27, 2 белых/2 зелёных
                (TaskCheckers); интенсив — конечные поля (MathArt); остальные — DotArc. */}
            {course.id === 'ege-part2-2027' ? (
              <TaskCheckers pattern={course.pattern} className={styles.art} />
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
