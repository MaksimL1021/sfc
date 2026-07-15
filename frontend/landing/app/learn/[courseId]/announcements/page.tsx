import { AnnouncementsScreen } from '@/components/learn/AnnouncementsScreen';

export const metadata = { title: 'Объявления, курс SFC' };

export default function AnnouncementsPage({ params }: { params: { courseId: string } }) {
  return <AnnouncementsScreen courseId={params.courseId} />;
}
