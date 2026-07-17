import Link from 'next/link';

import { CARDS } from '@/lib/numbers-data';

import styles from './NumbersGrid.module.css';

/**
 * Сетка номеров — стартовый экран раздела «Номера» (Confluence «Под ключ · Сетка
 * номеров»). 25 карточек по 5 в ряд: 27 номеров ЕГЭ, где 19–21 схлопнуты в одну
 * карточку. Карточка — только переход внутрь номера, контента сама не раскрывает.
 */
export function NumbersGrid({ courseId }: { courseId: string }) {
  return (
    <div className={styles.page}>
      <div className="container">
        <nav className={styles.grid} aria-label="Сетка номеров">
          {CARDS.map((card) => (
            <Link
              key={card.id}
              href={`/learn/${courseId}/numbers/${card.id}`}
              className={styles.card}
              aria-label={`${card.label}: ${card.topic}`}
            >
              <span className={styles.badge}>{card.label}</span>
              <span className={styles.topic}>{card.topic}</span>
              <span className={styles.open}>Открыть</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
