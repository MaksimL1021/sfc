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
        <header className={styles.head}>
          <h1 className={styles.title}>Номера</h1>
          <p className={styles.lead}>
            Выбери номер, чтобы провалиться внутрь. У каждого номера свои грани: КР, ДЗ, NEW и
            Повторение. Номера 19, 20 и 21 идут единой связкой, поэтому это одна карточка.
          </p>
        </header>

        <nav className={styles.grid} aria-label="Сетка номеров">
          {CARDS.map((card) => (
            <Link key={card.id} href={`/learn/${courseId}/numbers/${card.id}`} className={styles.card}>
              <span className={styles.num}>{card.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
