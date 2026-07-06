import { type Course, type CourseDetail } from '@/lib/courses';

import {
  DotArc,
  PartTwoMark,
  SummitContours,
  SummitRidge,
  TaskFourGrid,
  TaskMonogram,
  TaskNest,
  TaskNumerals,
  TaskRoute,
  TaskScaleCrop,
  TaskSpecimen,
} from './accents';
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
            {detail.heroArt === 'fourgrid' ? (
              <TaskFourGrid pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'nest' ? (
              <TaskNest pattern={course.pattern} className={`${styles.art} ${styles.artNest}`} />
            ) : detail.heroArt === 'route' ? (
              <TaskRoute pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'monogram' ? (
              <TaskMonogram pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'crop' ? (
              <TaskScaleCrop pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'part2' ? (
              <PartTwoMark pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'specimen' ? (
              <TaskSpecimen pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'numerals' ? (
              <TaskNumerals pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'ridge' ? (
              <SummitRidge pattern={course.pattern} className={styles.art} />
            ) : detail.heroArt === 'summit' ? (
              <SummitContours pattern={course.pattern} className={styles.art} />
            ) : (
              <DotArc pattern={course.pattern} className={styles.art} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
