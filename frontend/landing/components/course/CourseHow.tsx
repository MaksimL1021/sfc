import { Reveal } from '@/components/common/Reveal';
import type { CourseFact, CoursePattern } from '@/lib/courses';

import { CheckerFan } from './accents';
import { SectionHead } from './SectionHead';
import styles from './CourseHow.module.css';

/**
 * «Как проходит обучение» — course-specific mechanics (distinct from the abstract
 * platform-loop block on Главная). Layout per ШАД «Зачем участвовать»: a checker
 * fan + two columns of label/text around a central connector line with markers.
 */
export function CourseHow({ steps, pattern }: { steps: CourseFact[]; pattern: CoursePattern }) {
  const mid = Math.ceil(steps.length / 2);
  const columns = [steps.slice(0, mid), steps.slice(mid)];

  return (
    <section id="how" className={styles.how}>
      <Reveal className="container">
        <SectionHead>Как проходит обучение</SectionHead>

        <div className={styles.body}>
          <div className={styles.fanCol}>
            <CheckerFan pattern={pattern} className={styles.fan} />
          </div>

          <div className={styles.steps}>
            <div className={styles.col}>
              {columns[0].map((step) => (
                <div className={styles.step} key={step.label}>
                  <div className={styles.label}>{step.label}</div>
                  <p className={styles.text}>{step.text}</p>
                </div>
              ))}
            </div>

            <div className={styles.connector} aria-hidden="true">
              <span className={styles.mPill} />
              <span className={styles.mDot} />
              <span className={styles.mDot} />
              <span className={styles.mSquare} />
            </div>

            <div className={styles.col}>
              {columns[1].map((step) => (
                <div className={styles.step} key={step.label}>
                  <div className={styles.label}>{step.label}</div>
                  <p className={styles.text}>{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
