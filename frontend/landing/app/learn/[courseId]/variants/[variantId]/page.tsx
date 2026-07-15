import { notFound } from 'next/navigation';

import { VariantScreen } from '@/components/learn/VariantScreen';
import { realVariant } from '@/lib/variants-data';

export function generateMetadata({ params }: { params: { variantId: string } }) {
  const v = realVariant(params.variantId);
  return { title: v ? `${v.name}, варианты SFC` : 'Вариант, курс SFC' };
}

export default function VariantPage({
  params,
}: {
  params: { courseId: string; variantId: string };
}) {
  // Провал внутрь есть только у реальных вариантов (там наше видео); прочее
  // уводит наружу и своей страницы не имеет.
  if (!realVariant(params.variantId)) notFound();
  return <VariantScreen courseId={params.courseId} variantId={params.variantId} />;
}
