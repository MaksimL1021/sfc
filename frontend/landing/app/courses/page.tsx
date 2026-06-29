'use client';

import { CourseCard } from '@/components/courses/CourseCard';
import { useAuth } from '@/lib/auth';
import { COURSES } from '@/lib/courses';

import styles from './Courses.module.css';

export default function CoursesPage() {
  const { isAuthed, hasCourses } = useAuth();
  const showOwned = isAuthed && hasCourses;

  const ownedCourses = COURSES.filter((course) => course.owned);

  return (
    <>
      {showOwned && ownedCourses.length > 0 && (
        <section className={styles.myCourses}>
          <div className="container">
            <h2 className={styles.secTitle}>Активные</h2>
            <div className={styles.grid}>
              {ownedCourses.map((course, index) => (
                <CourseCard key={course.id} course={course} owned seed={index + 1} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={styles.allCourses}>
        <div className="container">
          {showOwned && <h2 className={styles.secTitle}>Все курсы</h2>}
          <div className={styles.grid}>
            {COURSES.map((course, index) => (
              <CourseCard
                key={course.id}
                course={course}
                owned={showOwned && course.owned}
                seed={index + 1}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
