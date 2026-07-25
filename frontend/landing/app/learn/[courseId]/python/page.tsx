import { PythonScreen } from '@/components/learn/python/PythonScreen';

export const metadata = { title: 'Python, курс SFC' };

export default function PythonPage({ params }: { params: { courseId: string } }) {
  return <PythonScreen courseId={params.courseId} />;
}
