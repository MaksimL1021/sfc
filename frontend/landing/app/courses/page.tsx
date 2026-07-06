'use client';

import { CourseCard } from '@/components/courses/CourseCard';
import { useAuth } from '@/lib/auth';
import {
  accessState,
  cardState,
  isClosed,
  isGoneForUser,
  COURSES,
  type Course,
} from '@/lib/courses';

import styles from './Courses.module.css';

/**
 * Каталог курсов (спека «Каталог курсов — описание», решение 03.07.2026:
 * секций «Мои»/«Все» нет). Все видят один плоский грид в порядке лайнапа:
 * на трёх курсах секции давали дубли карточек, а состояние доступа и так
 * живёт на самой карточке («Доступен до …»/«Доступ истёк», кнопка «Перейти»).
 */
export default function CoursesPage() {
  const { isAuthed, coursesPreview } = useAuth();

  // Закрытый по дате курс исчезает из каталога целиком. Разовый курс с истёкшим
  // доступом тоже пропадает (фактически закрылся) — виден только «под ключ» с «Продлить».
  const catalogue = COURSES.filter(
    (course) =>
      !isClosed(course) && !isGoneForUser(course, accessState(course, isAuthed, coursesPreview)),
  );

  const stateOf = (course: Course) =>
    cardState(course, accessState(course, isAuthed, coursesPreview));

  if (catalogue.length === 0) {
    return (
      <section className={styles.allCourses}>
        <div className="container">
          <p className={styles.empty}>
            Каталог пока пуст. Загляни позже: здесь появятся новые курсы.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.allCourses}>
      <div className={styles.wide}>
        <div className={styles.grid}>
          {catalogue.map((course) => (
            <CourseCard key={course.id} course={course} state={stateOf(course)} />
          ))}
        </div>
      </div>
    </section>
  );
}
