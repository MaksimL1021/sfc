'use client';

import { useAuth } from '@/lib/auth';
import {
  accessState,
  buyState,
  getCourseDetail,
  DEFAULT_BENEFITS,
  type Course,
} from '@/lib/courses';

import { CourseHero } from './CourseHero';
import { CourseVideo } from './CourseVideo';
import { CourseBenefits } from './CourseBenefits';
import { CoursePricing } from './CoursePricing';

/**
 * Client wrapper for the shared course-page template. Reads auth, derives the
 * purchase state, and renders the same blocks for every course — only the
 * per-course `detail` data differs. Body content is identical for everyone;
 * hero / pricing / final CTA switch on the purchase state.
 */
export function CoursePage({ course }: { course: Course }) {
  const { isAuthed, coursesPreview } = useAuth();
  const state = buyState(course, accessState(course, isAuthed, coursesPreview));
  const detail = getCourseDetail(course);

  return (
    <>
      <CourseHero course={course} detail={detail} />
      <CourseBenefits items={detail.benefits ?? DEFAULT_BENEFITS} course={course} />
      {detail.hasVideo && <CourseVideo title={detail.videoTitle} />}
      <CoursePricing course={course} state={state} />
    </>
  );
}
