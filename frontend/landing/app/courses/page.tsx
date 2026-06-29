'use client';

import { CourseCard } from '@/components/courses/CourseCard';
import { useAuth } from '@/lib/auth';
import { COURSES } from '@/lib/courses';

import styles from './Courses.module.css';

export default function CoursesPage() {
  const { state } = useAuth();
  const hasCourses = state === 'owner';

  const ownedCourses = COURSES.filter((course) => course.owned);

  return (
    <>
      {hasCourses && ownedCourses.length > 0 && (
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
          {hasCourses && <h2 className={styles.secTitle}>Все курсы</h2>}
          <div className={styles.grid}>
            {COURSES.map((course, index) => (
              <CourseCard
                key={course.id}
                course={course}
                owned={hasCourses && course.owned}
                seed={index + 1}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
