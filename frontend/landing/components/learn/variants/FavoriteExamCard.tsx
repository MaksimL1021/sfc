import Link from 'next/link';
import type { FavoriteExamTask } from '@/lib/variant-exam';
import { WorkTaskCard } from '../numbers/WorkTaskCard';
import { ExamCondition } from './ExamCondition';

export function FavoriteExamCard({
  course,
  task,
  remove,
}: {
  course: string;
  task: FavoriteExamTask;
  remove: () => void;
}) {
  return (
    <WorkTaskCard
      task={undefined}
      favoriteEnabled
      favored
      toggleFavorite={remove}
      index={task.number - 1}
      open={false}
      onToggle={() => {}}
      heading={
        <strong>
          {task.title} · №{task.number}
        </strong>
      }
      footer={
        <div>
          <Link
            className="btn btn-sm btn-outline"
            href={`/learn/${course}/variants/${task.variantId}?task=${task.number}`}
          >
            К заданию в варианте
          </Link>
          {task.files.map((f) => (
            <a className="btn btn-sm btn-outline" key={f.url} href={f.url} download={f.name}>
              {f.name}
            </a>
          ))}
        </div>
      }
    >
      <ExamCondition task={task} />
    </WorkTaskCard>
  );
}
