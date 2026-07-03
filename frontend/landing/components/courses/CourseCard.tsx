import Link from 'next/link';

import type { CardState, Course } from '@/lib/courses';

import styles from './CourseCard.module.css';
import { CourseMorphArt } from './CourseMorphArt';
import { courseShape } from './morphShapes';

interface CourseCardProps {
  course: Course;
  /** Card state for the current user — the card looks identical in «Мои» and «Все». */
  state: CardState;
}

/** Подпись доступа в зоне под описанием — только у владельца. */
function accessLabel(course: Course, state: CardState): string | null {
  if (state === 'active') {
    // Разовая оплата открывает доступ ровно до даты закрытия курса.
    const until = course.accessUntil ?? course.closesAt;
    return until === undefined ? null : `Доступен до ${until}`;
  }
  if (state === 'expired') return 'Доступ истёк';
  return null;
}

export function CourseCard({ course, state }: CourseCardProps) {
  const label = accessLabel(course, state);

  return (
    <article className={`${styles.card} morph-host`}>
      <h3 className={styles.title}>{course.title}</h3>
      <p className={styles.desc}>{course.desc}</p>

      <div className={styles.band}>
        {label !== null && <span className={styles.access}>{label}</span>}
        <CourseMorphArt
          pattern={course.pattern}
          shape={courseShape(course.id)}
          className={styles.bandArt}
        />
      </div>

      {/* Цену на карточке не показываем (решение 03.07) — подвал только из кнопок. */}
      <div className={styles.foot}>
        <div className={styles.actions}>
          {state === 'active' ? (
            <>
              <a href="#" className="btn btn-primary btn-sm">
                Перейти
              </a>
              <Link href={`/courses/${course.id}`} className="btn btn-outline btn-sm">
                Подробнее
              </Link>
            </>
          ) : (
            <>
              <Link href={`/courses/${course.id}`} className="btn btn-primary btn-sm">
                Подробнее
              </Link>
              {state === 'soon' ? (
                <button type="button" className="btn btn-outline btn-sm" disabled>
                  Купить
                </button>
              ) : (
                <a href="#" className="btn btn-outline btn-sm">
                  Купить
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
