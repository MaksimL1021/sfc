/* eslint-disable @next/next/no-img-element -- decorative static SVG assets */
import { Reveal } from '@/components/common/Reveal';

import styles from './HowSection.module.css';

interface Step {
  num: string;
  label: string;
  desc: string;
}

const STEPS: Step[] = [
  {
    num: '01',
    label: 'Смотришь видеоурок.',
    desc: 'Каждая тема — это видео, где всё разбирается с нуля. Все материалы лежат рядом, на платформе.',
  },
  {
    num: '02',
    label: 'Закрепляешь на практике.',
    desc: 'После теории — задачи формата ЕГЭ прямо на платформе. Понимание превращается в навык там же, не отходя.',
  },
  {
    num: '03',
    label: 'Сразу видишь результат.',
    desc: 'Автопроверка показывает ответ моментально — не нужно ждать и гадать, верно или нет.',
  },
  {
    num: '04',
    label: 'План есть, но он не обязателен.',
    desc: 'Есть выстроенный маршрут от темы к теме — следуй по нему и ничего не упустишь. А хочешь — бери только то, что нужно именно тебе. Жёстких рамок нет.',
  },
  {
    num: '05',
    label: 'Учишься в своём темпе.',
    desc: 'Никаких потоков и расписаний. Занимаешься тогда, когда удобно, и столько, сколько нужно.',
  },
];

export function HowSection() {
  return (
    <section className={styles.how}>
      <Reveal className="container">
        <h2 className={styles.title}>
          Как проходит <span className={styles.accent}>обучение</span>
        </h2>
        <div className={styles.grid}>
          <div className={styles.aside}>
            <div className={styles.figure}>
              <img src="/art/shad-pattern.svg" alt="" aria-hidden="true" />
            </div>
          </div>

          <div className={styles.morse}>
            <img src="/art/morse.svg" alt="" aria-hidden="true" />
          </div>

          <div className={styles.list}>
            {STEPS.map((step) => (
              <div key={step.num} className={styles.step}>
                <div className={styles.num}>{step.num}</div>
                <div>
                  <div className={styles.label}>{step.label}</div>
                  <div className={styles.desc}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
