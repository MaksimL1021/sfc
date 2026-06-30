import Link from 'next/link';

import { formatPrice, type Course } from '@/lib/courses';

import { CourseArt } from './CourseArt';
import styles from './CourseCard.module.css';

interface CourseCardProps {
  course: Course;
  /** Effective ownership in the current auth state (owned && logged in with courses). */
  owned: boolean;
}

export function CourseCard({ course, owned }: CourseCardProps) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>{course.title}</h3>
      <p className={styles.desc}>{course.desc}</p>

      <div className={styles.band}>
        {owned ? (
          <span className={`${styles.status} ${styles.own}`}>Доступ до {course.accessUntil}</span>
        ) : course.status === 'open' ? (
          <span className={`${styles.status} ${styles.open}`}>В продаже</span>
        ) : (
          <span className={`${styles.status} ${styles.soon}`}>Скоро</span>
        )}
        <CourseArt pattern={course.pattern} />
      </div>

      <div className={styles.foot}>
        {owned ? (
          <>
            {/* Empty price-row spacer keeps the divider + buttons level with buy cards. */}
            <div className={styles.info} />
            <div className={styles.actions}>
              <a href="#" className="btn btn-primary btn-sm">
                Продолжить
              </a>
              <Link href={`/courses/${course.id}`} className="btn btn-outline btn-sm">
                Подробнее
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className={styles.info}>
              <span className={styles.price}>
                {formatPrice(course.priceFull)} / {formatPrice(course.priceInstallment)}
              </span>
            </div>
            <div className={styles.actions}>
              <Link href={`/courses/${course.id}`} className="btn btn-primary btn-sm">
                Подробнее
              </Link>
              {course.status === 'soon' ? (
                <button type="button" className="btn btn-outline btn-sm" disabled>
                  Купить
                </button>
              ) : (
                <a href="#" className="btn btn-outline btn-sm">
                  Купить
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
