'use client';

import { useState } from 'react';
import { getBankFile, type BankEntry } from '@/lib/task-bank';
import { IconFileDownload } from '../numbers/TaskCondition';
import { WorkTaskCard } from '../numbers/WorkTaskCard';
import q from '../numbers/NumberScreen.module.css';
import styles from './BankScreen.module.css';

const difficultyLabels = ['Базовый', 'Средний', 'Сложный', 'Гроб'];

function fileLabels(files: BankEntry['files']) {
  if (files.length < 2) return [];
  const formats = files.map(({ name }) => name.match(/\.([a-z0-9]+)$/i)?.[1].toUpperCase());
  const mixedFormats = new Set(formats).size > 1;
  return files.map(({ name }, i) => {
    const format = formats[i];
    if (format && formats.filter((ext) => ext === format).length === 1) return format;
    const variant = name.match(/(?:^|[0-9_ -])([abаб])\.[^.]+$/i)?.[1];
    if (!variant) return name;
    const letter = /[aа]/i.test(variant) ? 'А' : 'Б';
    return mixedFormats && format ? `${letter} · ${format}` : letter;
  });
}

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
  const labels = fileLabels(task.files);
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
          {[`ID_${task.sourceId}`, task.sourceLabel, difficultyLabels[task.difficulty] ?? 'Сложность не указана']
            .filter(Boolean).join(' · ')}
        </span>
      }
      fileActions={
        <>
          {task.files.map((file, slot) => (
            <button
              type="button"
              key={slot}
              className={labels[slot] ? `${q.fileBtn} ${q.fileBtnLabeled}` : q.fileBtn}
              aria-label={`Скачать ${file.name}`}
              title={file.name}
              onClick={() => void download(slot)}
            >
              <IconFileDownload />
              {labels[slot] && <span className={q.fileBtnText}>{labels[slot]}</span>}
            </button>
          ))}
          {downloadFailed && <span role="alert">Не удалось скачать файл. Попробуй ещё раз.</span>}
        </>
      }
      favored={starred}
      toggleFavorite={toggle}
      task={{
        answer: task.answer?.replace(/(?:\\r)?\\n(?![a-zA-Z])/g, '\n') || null,
        file_url: null,
        file_url_b: null,
      }}
      open={open}
      onToggle={() => setOpen((value) => !value)}
    >
      <div
        className={`${q.condText} ${styles.body}`}
        data-number={task.number}
        dangerouslySetInnerHTML={{ __html: task.html }}
      />
    </WorkTaskCard>
  );
}
