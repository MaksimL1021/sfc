import { notFound } from 'next/navigation';

import { VariantScreen } from '@/components/learn/VariantScreen';
import { variantPage } from '@/lib/variants-data';

export function generateMetadata({ params }: { params: { variantId: string } }) {
  const v = variantPage(params.variantId);
  return { title: v ? `${v.name}, варианты SFC` : 'Вариант, курс SFC' };
}

export default function VariantPage({
  params,
}: {
  params: { courseId: string; variantId: string };
}) {
  // Своя страница есть у официальных вариантов (с нашим разбором) и у вариантов
  // Яндекса (страница та же, но с заглушкой вместо плеера). Авторские уводят
  // наружу прямо с плитки и своей страницы не имеют.
  if (!variantPage(params.variantId)) notFound();
  return <VariantScreen courseId={params.courseId} variantId={params.variantId} />;
}
