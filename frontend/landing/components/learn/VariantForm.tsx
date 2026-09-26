'use client';

import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import type { Timecode, VariantDraft, VariantRow } from '@/lib/variants-api';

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

/** Строка таймкодов в текстовом виде: «02:40 Задания 1 по 8» на строку. */
function timecodesToText(timecodes: Timecode[]): string {
  return timecodes.map((t) => `${t.time} ${t.label}`).join('\n');
}

function parseTimecodes(text: string): Timecode[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(' ');
      return at === -1
        ? { time: line, label: 'Разбор' }
        : { time: line.slice(0, at), label: line.slice(at + 1).trim() };
    });
}

/**
 * Форма варианта: добавление и правка. Вариант у нас не решается, поэтому полей
 * ровно четыре: год, раздел, имя и ссылка на источник, плюс таймкоды разбора.
 *
 * Пустые таймкоды означают «разбора нет»: страница варианта покажет пунктирную
 * рамку вместо плеера. Набираются построчно, «время пробел подпись», потому что
 * их переносят из описания видео, а не набирают по одному.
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
  onSubmit: (draft: VariantDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const years = [...new Set(known.map((k) => k.year))];
  const [name, setName] = useState(variant?.name ?? '');
  const [id, setId] = useState(variant?.id ?? '');
  const [idTouched, setIdTouched] = useState(Boolean(variant));
  const [year, setYear] = useState(variant?.year ?? years[0] ?? '');
  const [section, setSection] = useState(variant?.section ?? known[0]?.section ?? '');
  const [sourceUrl, setSourceUrl] = useState(variant?.source_url ?? '');
  const [timecodes, setTimecodes] = useState(timecodesToText(variant?.timecodes ?? []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalId = idTouched ? id.trim() : slugify(name);
  const ready =
    name.trim() !== '' &&
    finalId !== '' &&
    year.trim() !== '' &&
    section.trim() !== '' &&
    sourceUrl.trim() !== '';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        id: finalId,
        year: year.trim(),
        section: section.trim(),
        name: name.trim(),
        source_url: sourceUrl.trim(),
        timecodes: parseTimecodes(timecodes),
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить вариант.');
      setBusy(false);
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
            по строке на метку: время, пробел, подпись. Пусто — разбора нет, вместо плеера будет
            пунктирная рамка
          </span>
        </span>
      </label>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.actions}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !ready}>
          {busy ? 'Сохраняем…' : variant ? 'Сохранить' : 'Добавить вариант'}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={busy}>
          Отмена
        </button>
      </div>
    </form>
  );
}
