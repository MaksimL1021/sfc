import { CourseHeader } from '@/components/learn/CourseHeader';

/**
 * Course-interior shell. The global course header (Confluence «Навигация курса»)
 * replaces the site header here; the site Header/Footer hide themselves on
 * /learn/* (see components/layout/Header.tsx). No footer inside a course.
 */
export default function CourseLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { courseId: string };
}) {
  return (
    <>
      <CourseHeader courseId={params.courseId} />
      {children}
    </>
  );
}
