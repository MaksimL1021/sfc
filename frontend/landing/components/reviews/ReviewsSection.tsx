'use client';

import { useState, type CSSProperties } from 'react';

import { MathArt } from '@/components/common/MathArt';

import { REVIEWS } from './reviewsData';
import styles from './Reviews.module.css';

/**
 * Страница «Отзывы»: карточки как игральные карты, разложены веером снизу экрана
 * (виден только верх). При наведении/фокусе карта раскрывает полный отзыв окном
 * в правом верхнем углу.
 *
 * Веер строится трансформами: у каждой карты свой угол --rot и смещение по дуге
 * (--x/--y). Карта «100» открыта по умолчанию только при первом открытии страницы;
 * как только пользователь начал водить по вееру (interacted), авто-открытие
 * снимается и дальше окна показываются лишь по наведению. На узких экранах веер
 * раскладывается в вертикальный список раскрытых карт (см. .module.css).
 */
const FAN_RADIUS = 930; // радиус дуги веера, px
const FAN_STEP = 6.6; // угол между соседними картами, deg

export function ReviewsSection() {
  const mid = (REVIEWS.length - 1) / 2;
  // Пока пользователь не тронул веер, карта «100» открыта (интро). После первого
  // наведения снимаем интро → авто-открытие больше не возвращается.
  const [interacted, setInteracted] = useState(false);

  return (
    <section className={styles.section}>
      <div className="container">
        <header className={styles.head}>
          <h1 className={styles.title}>Отзывы</h1>
          <p className={styles.lead}>
            Реальные истории тех, кто уже сдал ЕГЭ по информатике: балл и как шла подготовка.
            <span className={styles.leadHint}>
              {' '}
              Наведи на любую карту в веере, чтобы прочитать отзыв целиком.
            </span>
          </p>
        </header>
      </div>

      <ul className={styles.fan}>
        {REVIEWS.map((review, i) => {
          const angle = (i - mid) * FAN_STEP;
          const rad = (angle * Math.PI) / 180;
          const x = Math.round(FAN_RADIUS * Math.sin(rad));
          const y = Math.round(FAN_RADIUS * (1 - Math.cos(rad)));
          const cardStyle = {
            '--x': `${x}px`,
            '--y': `${y}px`,
            '--rot': `${angle}deg`,
          } as CSSProperties;

          // «100» открыта по умолчанию только до первого взаимодействия
          const isIntro = review.score === 100 && !interacted;
          const cardClass = isIntro ? `${styles.card} ${styles.intro}` : styles.card;

          return (
            <li
              key={review.id}
              className={cardClass}
              style={cardStyle}
              tabIndex={0}
              // Карты не кликабельны: гасим фокус-по-клику мышью, чтобы отзыв не
              // «залипал» открытым. Наведение и Tab-фокус (клавиатура) работают.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={interacted ? undefined : () => setInteracted(true)}
              onFocus={interacted ? undefined : () => setInteracted(true)}
            >
              {/* Лицо карты в покое: балл в углах (как ранг) и геом-эмблема */}
              <div className={styles.face} aria-hidden="true">
                <span className={styles.rank}>{review.score}</span>
                <MathArt kind="symmetry" className={styles.emblem} />
                <span className={`${styles.rank} ${styles.rankBottom}`}>{review.score}</span>
              </div>

              {/* Раскрытый отзыв: виден при наведении/фокусе */}
              <div className={styles.full}>
                <div className={styles.scoreRow}>
                  <span className={styles.score}>{review.score}</span>
                  <span className={styles.scoreCap}>балл ЕГЭ</span>
                </div>
                <p className={styles.text}>{review.text}</p>
                <footer className={styles.who}>
                  <span className={styles.name}>{review.name}</span>
                </footer>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
