'use client';

import { useState } from 'react';
import { getBankFile, type BankEntry } from '@/lib/task-bank';
import { WorkTaskCard } from '../numbers/WorkTaskCard';
import q from '../numbers/NumberScreen.module.css';
import styles from './BankScreen.module.css';

const difficultyLabels = ['Базовый', 'Средний', 'Сложный', 'Гроб'];

export function BankCard({
  task,
  courseId,
  starred,
  toggle,
}: {
  task: BankEntry;
  courseId: string;
  starred: boolean;
  toggle: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);
  async function download(slot: number) {
    setDownloadFailed(false);
    try {
      const { url } = await getBankFile(courseId, task.sourceId, slot, task.version);
      window.location.assign(url);
    } catch {
      setDownloadFailed(true);
    }
  }
  return (
    <WorkTaskCard
      index={0}
      heading={
        <span className={styles.source}>
          №{task.number.replace('-', '–')} · ID_{task.sourceId} · {difficultyLabels[task.difficulty] ?? 'Сложность не указана'}
        </span>
      }
      favored={starred}
      toggleFavorite={toggle}
      task={{
        answer: task.answer || null,
        file_url: null,
        file_url_b: null,
      }}
      open={open}
      onToggle={() => setOpen((value) => !value)}
    >
      <div
        className={`${q.condText} ${styles.body}`}
        dangerouslySetInnerHTML={{ __html: task.html }}
      />
      {task.files.length > 0 && (
        <div className={styles.attachments}>
          {task.files.map((file, slot) => (
            <button type="button" key={slot} className={q.fileBtn}
              onClick={() => void download(slot)} aria-label={`Скачать ${file.name}`}>{file.name}</button>
          ))}
          {downloadFailed && <span role="alert">Не удалось скачать файл. Попробуй ещё раз.</span>}
        </div>
      )}
    </WorkTaskCard>
  );
}
