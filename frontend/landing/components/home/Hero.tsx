import { HeroAccent } from './HeroAccent';
import { ScrollHint } from './ScrollHint';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero}>
      <div className={`container ${styles.grid}`}>
        <div>
          <h1 className={styles.slogan}>
            <span className={styles.hl}>Для тех, кому реально надо.</span>
          </h1>
          <div className={styles.sub}>
            <p>Авторские курсы для подготовки к ЕГЭ по информатике.</p>
            <p>
              Выверенный баланс теории и практики. Упор на понимание материала и нацеленность на
              результат, а не на зубрёжку ради галочки.
            </p>
          </div>
        </div>
        <div className={styles.accentCol}>
          <HeroAccent />
        </div>
      </div>
      <ScrollHint />
    </section>
  );
}
