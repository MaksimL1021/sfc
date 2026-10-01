'use client';

import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { parseTimecodes, razborSize, RAZBOR_ACCEPT, type Timecode } from '@/lib/razbor';
import type { VariantDraft, VariantRow } from '@/lib/variants-api';

import styles from './VariantForm.module.css';

/** Слаг из названия: кириллица в латиницу, пробелы в дефисы. Черновик, который
 *  редактор может поправить руками — id потом не меняется никогда. */
const RU_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'c',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ы: 'y',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ь: '',
  ъ: '',
};

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .split('')
    .map((ch) => RU_MAP[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/**
 * Форма варианта: добавление и правка. Вариант у нас не решается, поэтому полей
 * про саму витрину ровно четыре: год, раздел, имя и ссылка на источник.
 *
 * Разбор (файл и таймкоды) форма берёт на себя ТОЛЬКО при создании: страницы
 * варианта ещё нет, а заливать видео сразу, одним заходом, — обычное дело. У уже
 * существующего варианта разбор правят на его странице, там же, где он виден
 * (полоса `VideoAdmin`, та же, что у работы номера): два места правки одного и
 * того же расходятся рано или поздно.
 *
 * `id` задаётся только при создании: по нему у учеников стоят отметки «решено»,
 * и смена id потеряла бы их.
 */
export function VariantForm({
  variant,
  known,
  onSubmit,
  onCancel,
}: {
  variant: VariantRow | null;
  /** Уже существующие пары год/раздел — подсказка, чтобы не плодить опечатки. */
  known: { year: string; section: string }[];
  /** `razbor.file === null` — разбор не прикладывали. Проценты отдаём наружу
   *  через `onProgress`: файл весит сотни мегабайт и едет минутами. */
  onSubmit: (
    draft: VariantDraft,
    razbor: { file: File | null; timecodes: Timecode[] },
    onProgress: (percent: number) => void,
  ) => Promise<void>;
  onCancel: () => void;
}) {
  const years = [...new Set(known.map((k) => k.year))];
  const [name, setName] = useState(variant?.name ?? '');
  const [id, setId] = useState(variant?.id ?? '');
  const [idTouched, setIdTouched] = useState(Boolean(variant));
  const [year, setYear] = useState(variant?.year ?? years[0] ?? '');
  const [section, setSection] = useState(variant?.section ?? known[0]?.section ?? '');
  const [sourceUrl, setSourceUrl] = useState(variant?.source_url ?? '');
  // Разбор прикладывают только при создании, у правки этих полей нет.
  const [file, setFile] = useState<File | null>(null);
  const [timecodes, setTimecodes] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalId = idTouched ? id.trim() : slugify(name);
  // Метки без файла бэкенд не примет (разбора-то нет), и молча их потерять
  // нельзя: лучше сказать об этом до отправки.
  const orphanTimecodes = file === null && timecodes.trim() !== '';
  const ready =
    name.trim() !== '' &&
    finalId !== '' &&
    year.trim() !== '' &&
    section.trim() !== '' &&
    sourceUrl.trim() !== '' &&
    !orphanTimecodes;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    setProgress(null);
    try {
      await onSubmit(
        {
          id: finalId,
          year: year.trim(),
          section: section.trim(),
          name: name.trim(),
          source_url: sourceUrl.trim(),
        },
        { file, timecodes: parseTimecodes(timecodes) },
        setProgress,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить вариант.');
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <form className={`container ${styles.form}`} onSubmit={submit}>
      <div className={styles.head}>
        <button type="button" className={styles.back} onClick={onCancel}>
          ← К вариантам
        </button>
        <h2 className={styles.title}>{variant ? 'Правка варианта' : 'Новый вариант'}</h2>
      </div>

      <label className={styles.row}>
        <span className={styles.label}>Название</span>
        <input
          className={styles.input}
          value={name}
          maxLength={200}
          placeholder="Демоверсия 2027"
          onChange={(e) => setName(e.target.value)}
          disabled={busy}
          required
        />
      </label>

      <label className={styles.row}>
        <span className={styles.label}>Адрес на сайте</span>
        <span className={styles.control}>
          <input
            className={styles.input}
            value={finalId}
            maxLength={64}
            pattern="[a-z0-9][a-z0-9\-]*"
            onChange={(e) => {
              setIdTouched(true);
              setId(e.target.value);
            }}
            disabled={busy || variant !== null}
            required
          />
          <span className={styles.hint}>
            {variant
              ? 'не меняется: по нему стоят отметки «решено» у учеников'
              : 'часть ссылки /variants/…, латиницей; подставляется из названия'}
          </span>
        </span>
      </label>

      <label className={styles.row}>
        <span className={styles.label}>Учебный год</span>
        <span className={styles.control}>
          <input
            className={styles.input}
            value={year}
            maxLength={16}
            placeholder="2026/2027"
            list="variant-years"
            onChange={(e) => setYear(e.target.value)}
            disabled={busy}
            required
          />
          <datalist id="variant-years">
            {years.map((y) => (
              <option key={y} value={y} />
            ))}
          </datalist>
        </span>
      </label>

      <label className={styles.row}>
        <span className={styles.label}>Раздел</span>
        <span className={styles.control}>
          <input
            className={styles.input}
            value={section}
            maxLength={200}
            placeholder="Официальные варианты"
            list="variant-sections"
            onChange={(e) => setSection(e.target.value)}
            disabled={busy}
            required
          />
          <datalist id="variant-sections">
            {[...new Set(known.filter((k) => k.year === year).map((k) => k.section))].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <span className={styles.hint}>нового раздела ещё нет — он появится сам</span>
        </span>
      </label>

      <label className={styles.row}>
        <span className={styles.label}>Ссылка на источник</span>
        <span className={styles.control}>
          <input
            className={styles.input}
            type="url"
            value={sourceUrl}
            maxLength={500}
            placeholder="https://kompege.ru/variant?kim=…"
            onChange={(e) => setSourceUrl(e.target.value)}
            disabled={busy}
            required
          />
          <span className={styles.hint}>там вариант и решают: сам вариант мы не храним</span>
        </span>
      </label>

      {variant === null && (
        <>
          {/* Ряд не `label`, в отличие от остальных: кликабельной должна быть
              кнопка выбора файла, а не вся строка с подписью. */}
          <div className={styles.row}>
            <span className={styles.label}>Разбор</span>
            <span className={styles.control}>
              <label className={styles.file}>
                {file ? file.name : 'Выбрать файл разбора'}
                <input
                  type="file"
                  accept={RAZBOR_ACCEPT}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  disabled={busy}
                />
              </label>
              <span className={styles.hint}>
                {file
                  ? `${razborSize(file)}, поедет сразу после создания варианта`
                  : 'необязательно: разбор можно залить и потом, на странице варианта'}
              </span>
            </span>
          </div>

          <label className={styles.row}>
            <span className={styles.label}>Таймкоды разбора</span>
            <span className={styles.control}>
              <textarea
                className={styles.textarea}
                value={timecodes}
                rows={6}
                placeholder={'00:00 Вступление\n02:40 Задания 1 по 8'}
                onChange={(e) => setTimecodes(e.target.value)}
                disabled={busy}
              />
              <span className={styles.hint}>
                {orphanTimecodes
                  ? 'метки сохраняются вместе с файлом разбора: выбери файл или убери их'
                  : 'по строке на метку: время, пробел, подпись'}
              </span>
            </span>
          </label>
        </>
      )}

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.actions}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !ready}>
          {busy
            ? progress !== null && progress < 100
              ? `Загрузка разбора ${progress}%`
              : 'Сохраняем…'
            : variant
              ? 'Сохранить'
              : 'Добавить вариант'}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={busy}>
          Отмена
        </button>
      </div>
    </form>
  );
}
