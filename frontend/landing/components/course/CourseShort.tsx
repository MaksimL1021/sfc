import { Reveal } from '@/components/common/Reveal';

import type { CourseDetail } from '@/lib/courses';

import { DashedRing } from './accents';
import { SectionHead } from './SectionHead';
import styles from './CourseShort.module.css';

/**
 * «Коротко о курсе» — смысловой паспорт курса. Absorbs «Для кого» (the «Кому
 * подойдёт» row) and the high-level program scope (the «Что охватывает» fact).
 * Layout 1:1 with ШАД «Интенсивы» reference: a left margin holding a geom accent,
 * then label-left / bulleted-content-right rows separated by air (no rules).
 */
export function CourseShort({ detail }: { detail: CourseDetail }) {
  const rows = [
    ...detail.facts.map((fact) => ({ label: fact.label, items: [fact.text] })),
    ...(detail.audience.length > 0 ? [{ label: 'Кому подойдёт', items: detail.audience }] : []),
  ];

  return (
    <section className={styles.short}>
      <Reveal className="container">
        <SectionHead>Коротко о курсе</SectionHead>

        <div className={styles.body}>
          <div className={styles.accentCol}>
            <DashedRing className={styles.accent} />
          </div>

          <div className={styles.rows}>
            {rows.map((row) => (
              <div className={styles.row} key={row.label}>
                <div className={styles.label}>{row.label}</div>
                <ul className={styles.bullets}>
                  {row.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
