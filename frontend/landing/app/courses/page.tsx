'use client';

import { CourseCard } from '@/components/courses/CourseCard';
import { useAuth } from '@/lib/auth';
import { accessState, cardState, isClosed, COURSES, type Course } from '@/lib/courses';

import styles from './Courses.module.css';

/**
 * Каталог курсов (спека «Каталог курсов — описание», канон 02.07.2026).
 * Гость и авторизованный без оплат видят один плоский грид без под-заголовков.
 * Как только есть хоть один оплаченный курс, появляются секции «Мои» и «Все»
 * (подряд, не табы): «Мои» — хоть раз оплаченные, до даты закрытия курса,
 * независимо от состояния доступа; во «Все» — весь каталог целиком, включая
 * дубли курсов из «Мои». Карточки идентичны в обеих секциях.
 */
export default function CoursesPage() {
  const { isAuthed, coursesPreview } = useAuth();

  // Закрытый курс исчезает отовсюду: и из «Мои», и из «Все».
  const catalogue = COURSES.filter((course) => !isClosed(course));

  const stateOf = (course: Course) =>
    cardState(course, accessState(course, isAuthed, coursesPreview));
  const mine = catalogue.filter(
    (course) => accessState(course, isAuthed, coursesPreview) !== 'none',
  );
  const hasMine = mine.length > 0;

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
    <>
      {hasMine && (
        <section className={styles.myCourses}>
          <div className="container">
            <h2 className={styles.secTitle}>Мои</h2>
            <div className={styles.grid}>
              {mine.map((course) => (
                <CourseCard key={course.id} course={course} state={stateOf(course)} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={styles.allCourses}>
        <div className="container">
          {hasMine && <h2 className={styles.secTitle}>Все</h2>}
          <div className={styles.grid}>
            {catalogue.map((course) => (
              <CourseCard key={course.id} course={course} state={stateOf(course)} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
