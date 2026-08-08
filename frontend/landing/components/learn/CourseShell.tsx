'use client';

import type { ReactNode } from 'react';

import { CourseProgressProvider, LearnGate } from '@/lib/course-progress';

import { CourseHeader } from './CourseHeader';

/**
 * Client shell for the whole course interior: gates the area on login, then loads
 * the course progress once and shares it (header + all screens) via context. The
 * server-rendered page tree is passed through as `children`.
 */
export function CourseShell({ courseId, children }: { courseId: string; children: ReactNode }) {
  return (
    <LearnGate>
      <CourseProgressProvider courseId={courseId}>
        <CourseHeader courseId={courseId} />
        {children}
      </CourseProgressProvider>
    </LearnGate>
  );
}
