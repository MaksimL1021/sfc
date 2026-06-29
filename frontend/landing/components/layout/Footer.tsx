import Link from 'next/link';

import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer} id="footer">
      <div className="container">
        <div className={styles.grid}>
          <div className={`${styles.col} ${styles.brand}`}>
            <p>
              Платформа для подготовки к ЕГЭ по информатике. Понимание вместо зубрёжки.
            </p>
          </div>
          <div className={styles.col}>
            <h4>Поддержка</h4>
            <ul>
              <li>
                <a href="mailto:support@example.ru">support@example.ru</a>
              </li>
              <li>
                <a href="#">Telegram-поддержка</a>
              </li>
            </ul>
          </div>
          <div className={styles.col}>
            <h4>Соцсети</h4>
            <ul>
              <li>
                <a href="#">Telegram</a>
              </li>
              <li>
                <a href="#">ВКонтакте</a>
              </li>
              <li>
                <a href="#">YouTube</a>
              </li>
            </ul>
          </div>
          <div className={styles.col}>
            <h4>Документы</h4>
            <ul>
              <li>
                <a href="#">Оферта</a>
              </li>
              <li>
                <a href="#">Политика конфиденциальности</a>
              </li>
              <li>
                <a href="#">Согласие на обработку данных</a>
              </li>
            </ul>
          </div>
        </div>
        <div className={styles.bottom}>
          <span className={styles.copy}>© 2026</span>
          <nav>
            <Link href="/">Главная</Link>
            <Link href="/courses">Курсы</Link>
            <a href="#footer">Контакты</a>
          </nav>
          <div className={styles.acc}>
            <Link href="/">Войти</Link>
            <Link href="/">Регистрация</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
