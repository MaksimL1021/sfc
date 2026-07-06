import Link from 'next/link';

import { Reveal } from '@/components/common/Reveal';
import { COURSES, formatPrice, hasInstallment } from '@/lib/courses';

import styles from './PricingSection.module.css';

const MONEY = COURSES.filter((course) => course.status !== 'soon');

export function PricingSection() {
  const installmentCourse = COURSES.find((course) => hasInstallment(course));

  return (
    <section className={styles.pricing}>
      <Reveal className="container">
        <div className={styles.grid}>
          <div className={styles.lead}>
            <h2 className={styles.title}>
              Тарифы и <span className={styles.accent}>оплата</span>
            </h2>
            <p className={styles.text}>
              Оплата ручная, без автосписаний. У большинства курсов доступ покупается разом; у
              флагмана есть помесячный вариант, если удобнее растянуть платёж.
            </p>
            <div className={styles.note}>
              <span className={styles.noteLabel}>Важно</span>
              <span className={styles.noteText}>
                Доступ действует до даты закрытия курса, а в профиле ты всегда видишь свои покупки и
                статус доступа.
              </span>
            </div>
          </div>

          <div className={styles.cards}>
            {MONEY.map((course) => (
              <article key={course.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div>
                    <div className={styles.cardLabel}>
                      {hasInstallment(course) ? 'Помесячно или разом' : 'Разовая оплата'}
                    </div>
                    <h3 className={styles.cardTitle}>{course.title}</h3>
                  </div>
                  <div className={styles.priceWrap}>
                    <div className={styles.price}>{formatPrice(course.priceFull)}</div>
                    {hasInstallment(course) && course.priceInstallment !== undefined && (
                      <div className={styles.priceSub}>
                        или {formatPrice(course.priceInstallment)} в месяц
                      </div>
                    )}
                  </div>
                </div>

                <p className={styles.cardText}>{course.desc}</p>
                <div className={styles.cardFooter}>
                  <span className={styles.deadline}>Доступ до {course.closesAt}</span>
                  <Link href={`/courses/${course.id}`} className="btn btn-outline btn-sm">
                    Смотреть курс
                  </Link>
                </div>
              </article>
            ))}

            {installmentCourse && (
              <div className={styles.banner}>
                <div className={styles.bannerTitle}>Флагман можно оплачивать по месяцам</div>
                <div className={styles.bannerText}>
                  Если нужен старт без полной суммы сразу, у курса {installmentCourse.title} есть
                  помесячная оплата.
                </div>
                <Link href={`/courses/${installmentCourse.id}`} className="btn btn-primary btn-lg">
                  Перейти к тарифам
                </Link>
              </div>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
