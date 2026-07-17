import { notFound } from 'next/navigation';

import { NumberScreen } from '@/components/learn/numbers/NumberScreen';
import { FACES, getCard, type Face } from '@/lib/numbers-data';

export function generateMetadata({ params }: { params: { num: string } }) {
  const card = getCard(params.num);
  return { title: card ? `${card.label}, Номера, курс SFC` : 'Номер, курс SFC' };
}

export default function NumberPage({
  params,
  searchParams,
}: {
  params: { courseId: string; num: string };
  searchParams: { face?: string; block?: string };
}) {
  const card = getCard(params.num);
  if (!card) notFound();
  // Диплинк из «Избранного»: ?face=&block= открывают конкретную грань + блок.
  const face = FACES.some((f) => f.id === searchParams.face)
    ? (searchParams.face as Face)
    : undefined;
  return (
    <NumberScreen
      courseId={params.courseId}
      cardId={card.id}
      initialFace={face}
      initialBlock={searchParams.block}
    />
  );
}
