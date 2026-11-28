import { notFound } from 'next/navigation';
import { BankScreen } from '@/components/learn/task-bank/BankScreen';
import { BANK_COURSE } from '@/lib/course-profile';

export const metadata = { title: 'Банк задач, курс SFC' };

export default function BankPage({
  params,
}: {
  params: { courseId: string };
}) {
  if (params.courseId !== BANK_COURSE) notFound();
  return <BankScreen courseId={params.courseId} />;
}
