import { Reveal } from '@/components/common/Reveal';

import type { CourseFact } from '@/lib/courses';

import { DashedRing } from './accents';
import { SectionHead } from './SectionHead';
import styles from './CourseBenefits.module.css';

/**
 * «Что получишь» — the course page's main editorial block (after the video). Since
 * «как проходит» now lives only on Главная, the course page's job is to sell the
 * outcome: a handful of strong benefit points in the ШАД «Что получат участники»
 * style — a left-margin geom accent, then points on thin green hairlines.
 */
export function CourseBenefits({ items }: { items: CourseFact[] }) {
  return (
    <section className={styles.benefits}>
      <Reveal className="container">
        <SectionHead>Что получишь</SectionHead>

        <div className={styles.body}>
          <div className={styles.accentCol}>
            <DashedRing className={styles.accent} />
          </div>

          <ul className={styles.grid}>
            {items.map((item) => (
              <li key={item.label}>
                <div className={styles.label}>{item.label}</div>
                <p className={styles.desc}>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
