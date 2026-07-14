import { SectionStub } from '@/components/learn/SectionStub';

export const metadata = { title: 'Избранное, курс SFC' };

export default function FavoritesPage() {
  return (
    <SectionStub
      title="Избранное"
      note="Сквозной список задач, которые ты отметил звёздочкой по всему курсу. Пусто, пока ничего не отмечено. Экран в работе."
    />
  );
}
