/**
 * Общее для редактирования разбора: тип таймкода, перевод меток в текст и
 * обратно, что принимаем файлом и как показываем его размер.
 *
 * Разбор заводят из двух мест — полоса `VideoAdmin` (работа номера и готовый
 * вариант) и форма нового варианта, — и расходиться в мелочах они не должны:
 * что считать подписью метки, какие расширения предлагать, как называть размер.
 * Список расширений парный к `ALLOWED_VIDEO_SUFFIXES` в сервисе content.
 *
 * Метки набирают построчно, «время пробел подпись» («02:40 Задача 3»): их
 * переносят из описания видео целым куском, а не вводят по одной.
 */

/** Что предлагаем выбрать в файловом диалоге. */
export const RAZBOR_ACCEPT = '.mp4,.webm,.mov,.m4v';

export interface Timecode {
  time: string;
  label: string;
}

/** Метки в текст для textarea: по строке на метку. */
export function timecodesToText(timecodes: Timecode[]): string {
  return timecodes.map((t) => `${t.time} ${t.label}`).join('\n');
}

/** Текст из textarea в метки. Пустые строки пропускаем, строку без подписи
 *  («02:40») принимаем тоже: подпись подставляем сами, терять метку из-за этого
 *  незачем. */
export function parseTimecodes(text: string): Timecode[] {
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

/** Размер выбранного файла словами. Разборы весят сотни мегабайт, но у мелкого
 *  файла «0 МБ» читалось бы как «файл битый», поэтому про такой говорим прямо. */
export function razborSize(file: File): string {
  const mb = file.size / 1024 / 1024;
  return mb < 1 ? 'меньше 1 МБ' : `${mb.toFixed(0)} МБ`;
}

/** «02:40» или «1:02:40» → секунды. Мусор считаем нулём: лучше начать сначала,
 *  чем уронить страницу из-за опечатки в таймкоде. */
export function toSeconds(time: string): number {
  const parts = time.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** Секунды → «2:40» или «1:02:40». Часы показываем, только если они есть: у
 *  разбора одной работы их не бывает, и «0:02:40» читалось бы длиннее, чем надо. */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
