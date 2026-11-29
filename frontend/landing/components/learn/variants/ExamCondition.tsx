import type { Condition, ExamTask } from '@/lib/variant-exam';
import bank from '../task-bank/BankScreen.module.css';
import n from '../numbers/NumberScreen.module.css';

export function ExamCondition({ task }: { task: ExamTask }) {
  const html = (item: Condition) => (
    <div className={n.condText + ' ' + bank.body} dangerouslySetInnerHTML={{ __html: item.html }} />
  );
  return (
    <>
      {task.context && (
        <details>
          <summary>Условие игры из №19</summary>
          {html(task.context)}
          {task.context.files.map((f) => (
            <a key={f.url} href={f.url} download={f.name}>
              {f.name}
            </a>
          ))}
        </details>
      )}
      {html(task)}
    </>
  );
}
