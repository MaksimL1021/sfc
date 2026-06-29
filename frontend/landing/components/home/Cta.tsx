import Link from 'next/link';

import { Reveal } from '@/components/common/Reveal';

import styles from './Cta.module.css';

export function Cta() {
  return (
    <section className={styles.cta}>
      <Reveal className="container">
        <h2>Посмотрите курсы и выберите свой.</h2>
        <p>
          Все программы — по информатике, в одном разделе. Без давления: смотрите и выбираете сами.
        </p>
        <Link href="/courses" className="btn btn-primary btn-lg">
          Выбрать курсы
        </Link>
      </Reveal>
    </section>
  );
}
