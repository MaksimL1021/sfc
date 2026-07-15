import Link from 'next/link';

import { realVariant } from '@/lib/variants-data';

import styles from './VariantScreen.module.css';

/**
 * Single variant page — reached only from the «Реальные варианты и пробники»
 * tab (that is the only category with our own video разбор). Spec: Confluence
 * «Под ключ · Раздел „Варианты"» → «Страница варианта». Layout: video with a
 * timecodes plaque on the right, and under it an outbound link to the actual
 * variant (the student solves it on the external source). No timer, no input,
 * no auto-check here. Renders nothing for an unknown id; the route gates via
 * notFound().
 */
export function VariantScreen({ courseId, variantId }: { courseId: string; variantId: string }) {
  const v = realVariant(variantId);
  if (!v) return null;

  return (
    <div className={styles.page}>
      <div className="container">
        <Link href={`/learn/${courseId}/variants`} className={styles.back}>
          К вариантам
        </Link>

        <h1 className={styles.title}>{v.name}</h1>
        <p className={styles.lead}>
          Разбор варианта целиком. Сам вариант решаешь на источнике, ссылка под видео.
        </p>

        <div className={styles.head}>
          <div className={styles.video} role="img" aria-label={`Видео разбора: ${v.name}`}>
            <span className={styles.play} aria-hidden="true" />
            <span className={styles.videoLabel}>Видео разбора · {v.name}</span>
          </div>
          <div className={styles.timecodes}>
            <div className={styles.tcHead}>Таймкоды</div>
            <ul className={styles.tcList}>
              {v.timecodes.map((tc) => (
                <li key={tc.time}>
                  <button type="button" className={styles.tcItem}>
                    <span className={styles.tcTime}>{tc.time}</span>
                    <span className={styles.tcLabel}>{tc.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <a
          href={v.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`btn btn-outline btn-lg ${styles.source}`}
        >
          Открыть сам вариант на источнике
        </a>
      </div>
    </div>
  );
}
