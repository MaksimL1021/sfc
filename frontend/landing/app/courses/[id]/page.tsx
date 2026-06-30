import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CoursePage } from '@/components/course/CoursePage';
import { COURSES, getCourse } from '@/lib/courses';

export function generateStaticParams() {
  return COURSES.map((course) => ({ id: course.id }));
}

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const course = getCourse(params.id);
  if (!course) return {};
  return { title: `${course.title} — SFC`, description: course.desc };
}

export default function Page({ params }: { params: { id: string } }) {
  const course = getCourse(params.id);
  if (!course) notFound();
  return <CoursePage course={course} />;
}
