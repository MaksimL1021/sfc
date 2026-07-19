'use client';

/**
 * Client hooks that assemble full `Course` objects from three sources:
 * editorial content (local `COURSE_CONTENT`), commercial fields (course service,
 * public — fetched once and cached), and the current user's access grants (from
 * the auth context, kept fresh by `refreshAccess`).
 */

import { useEffect, useMemo, useState } from 'react';

import { useAuth } from './auth';
import { getCourses } from './course-api';
import { assembleCourse, COURSE_CONTENT, type Course } from './courses';
import type { CourseCommercial } from './types';

let commercialCache: Promise<CourseCommercial[]> | null = null;

function loadCommercial(): Promise<CourseCommercial[]> {
  commercialCache ??= getCourses().catch((err) => {
    commercialCache = null;
    throw err;
  });
  return commercialCache;
}

/**
 * Статичный фолбэк коммерции: каталог показывает карточки, даже если course-сервис
 * недоступен (например, ещё не поднят на проде → /api/courses пустой). Данные API
 * приоритетнее — фолбэк применяется только к курсам, которых нет в ответе. Цены —
 * заглушки, дата закрытия 15.07.2027 (совпадает с сидом course-сервиса).
 */
const FALLBACK_COMMERCIAL: CourseCommercial[] = [
  {
    id: 'ege-full-2027',
    title: 'ЕГЭ по информатике под ключ',
    price_full: 50000,
    price_installment: 6000,
    status: 'open',
    closes_at: '2027-07-15',
  },
  {
    id: 'ege-part2-2027',
    title: 'Курс по второй части',
    price_full: 29000,
    price_installment: null,
    status: 'open',
    closes_at: '2027-07-15',
  },
  {
    id: 'ege-intensive-2027',
    title: 'Интенсив перед экзаменом',
    price_full: 14000,
    price_installment: null,
    status: 'open',
    closes_at: '2027-07-15',
  },
];

/** Assemble the full catalogue (editorial ⊕ commercial ⊕ ownership). */
export function useCourses(): { courses: Course[]; loading: boolean } {
  const { myAccess } = useAuth();
  const [commercial, setCommercial] = useState<CourseCommercial[] | null>(null);

  useEffect(() => {
    let active = true;
    loadCommercial()
      .then((data) => {
        if (active) setCommercial(data);
      })
      .catch(() => {
        if (active) setCommercial([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const courses = useMemo<Course[]>(() => {
    if (commercial === null) return [];
    return COURSE_CONTENT.flatMap((content) => {
      const priced =
        commercial.find((c) => c.id === content.id) ??
        FALLBACK_COMMERCIAL.find((c) => c.id === content.id);
      if (priced === undefined) return [];
      const grant = myAccess.find((g) => g.course_id === content.id);
      return [assembleCourse(content, priced, grant)];
    });
  }, [commercial, myAccess]);

  return { courses, loading: commercial === null };
}

/** Assemble a single course by id (null while loading or if unknown). */
export function useCourse(id: string): { course: Course | null; loading: boolean } {
  const { courses, loading } = useCourses();
  const course = useMemo(() => courses.find((c) => c.id === id) ?? null, [courses, id]);
  return { course, loading };
}
