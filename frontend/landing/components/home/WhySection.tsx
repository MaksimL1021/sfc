import { Reveal } from '@/components/common/Reveal';

import { BitsArt, GraphArt, PracticeArt, ReachArt, SignalArt } from './FactArts';
import styles from './WhySection.module.css';

interface Fact {
  title: string;
  text: string;
  span: 'span3' | 'span2';
  art?: 'graph' | 'signal' | 'bits' | 'practice' | 'reach';
  last?: boolean;
}

const FACTS: Fact[] = [
  {
    title: 'Очень много практики.',
    text: 'Решаешь с первого занятия. Теория — ровно чтобы понять, дальше руки в задачах. Реальных заданий формата ЕГЭ здесь больше, чем где-либо.',
    span: 'span3',
    art: 'practice',
  },
  {
    title: 'Платформа, в которой удобно.',
    text: 'Вся подготовка в одном месте: уроки, задачи, проверка, прогресс. Не десяток чатов и гугл-доков, а собранный под учёбу инструмент.',
    span: 'span3',
    art: 'graph',
  },
  {
    title: 'Пригодится не только на ЕГЭ.',
    text: 'Информатику разбираем так, что она остаётся с тобой и работает дальше — в вузе и в программировании. Понял один раз — пользуешься всегда.',
    span: 'span2',
    art: 'reach',
  },
  {
    title: 'Система, которая ведёт к результату.',
    text: 'Подготовка выстроена по шагам: от базы к разбору сложных задач формата ЕГЭ. Двигаешься по программе — и уверенно растёшь к высокому баллу.',
    span: 'span2',
    art: 'signal',
  },
  {
    title: 'Актуальные материалы.',
    text: 'Отобрано только свежее и по делу — под текущий формат КЕГЭ. Никакой воды и устаревших задач из методичек.',
    span: 'span2',
    art: 'bits',
    last: true,
  },
];

function FactArt({ kind }: { kind: NonNullable<Fact['art']> }) {
  if (kind === 'graph') return <GraphArt />;
  if (kind === 'signal') return <SignalArt />;
  if (kind === 'practice') return <PracticeArt />;
  if (kind === 'reach') return <ReachArt />;
  return <BitsArt />;
}

export function WhySection() {
  return (
    <section id="why" className={styles.why}>
      <div className="container">
        <Reveal>
          <h2 className={styles.title}>
            Коротко о <span className={styles.accent}>главном</span>
          </h2>
          <div className={styles.grid}>
            {FACTS.map((fact) => (
              <div
                key={fact.title}
                className={[styles.fact, styles[fact.span], fact.last ? styles.last : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <h3>{fact.title}</h3>
                <p>{fact.text}</p>
                {fact.art && (
                  <div className={styles.art}>
                    <FactArt kind={fact.art} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
