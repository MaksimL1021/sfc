import { notFound } from 'next/navigation';

import { NumberScreen } from '@/components/learn/numbers/NumberScreen';
import { getCard } from '@/lib/numbers-data';

export function generateMetadata({ params }: { params: { num: string } }) {
  const card = getCard(params.num);
  return { title: card ? `${card.label}, Номера, курс SFC` : 'Номер, курс SFC' };
}

export default function NumberPage({ params }: { params: { courseId: string; num: string } }) {
  const card = getCard(params.num);
  if (!card) notFound();
  return <NumberScreen courseId={params.courseId} cardId={card.id} />;
}
