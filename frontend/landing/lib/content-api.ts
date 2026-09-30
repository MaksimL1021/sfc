/**
 * Клиент сервиса `content`: каталог задач по номерам. Картинки заданий приходят
 * коротко-живущими подписанными ссылками (`image_url`) — их отдаёт бэкенд из
 * объектного хранилища, сам сервис байты не проксирует. Правильных ответов в
 * ответе нет (проверка ввода будет серверной).
 */

import { API_BASE, ApiError, apiFetch, apiUpload } from './api';

export type Face = 'kr' | 'dz' | 'new' | 'repeat';

export interface ContentTask {
  id: string;
  number: string;
  subnumber: number;
  /** Слаг папки-грани из выгрузки (для тематической подгруппировки). */
  gran_slug: string;
  /** Каноническая грань приложения; null — пока не распознана. */
  face: Face | null;
  /** Подписанная ссылка на скриншот условия. null, когда условие уже есть текстом
   *  (`body_text`) — такой скриншот не показывается, и бэкенд его не подписывает. */
  image_url: string | null;
  /** Ответ задачи (из имени файла выгрузки); null — пока не известен. */
  answer: string | null;
  /** Текст условия (markdown), если задача только текстовая. null → рисуем картинку
   *  (в задании есть рисунок/схема). */
  body_text: string | null;
  /** Подписанная ссылка на картинку-иллюстрацию «гибридной» задачи: условие идёт
   *  текстом (`body_text`), а непереводимый фрагмент (граф-схема, чертёж) рисуется
   *  картинкой ПОД текстом. null → иллюстрации нет. */
  figure_url: string | null;
  /** Подписанная ссылка на приложенный файл с входными данными (задачи, которые
   *  нужно решать программой). null → скачивать нечего. */
  file_url: string | null;
  /** Второй приложенный файл («Б» вариант, например №27) — не null только вместе
   *  с file_url; тогда рисуем две подписанные кнопки «А»/«Б» вместо одной. */
  file_url_b: string | null;
}

export interface NumberDetail {
  id: string;
  tasks: ContentTask[];
}

export interface FaceBlocks {
  face: Face;
  blocks: string[];
}

export interface NumberSkeleton {
  id: string;
  faces: FaceBlocks[];
}

// Контент платный: во все запросы идёт `course`, бэкенд гейтит по доступу к курсу.

/** Лёгкий скелет всех номеров (грани → id блоков) для подсчёта готовности. */
export function getSkeleton(course: string, token: string): Promise<NumberSkeleton[]> {
  return apiFetch<NumberSkeleton[]>(`/content/skeleton?course=${encodeURIComponent(course)}`, {
    token,
  });
}

/** Номер с задачами и подписанными ссылками на картинки. */
export function getNumberContent(
  course: string,
  number: string,
  token: string,
): Promise<NumberDetail> {
  return apiFetch<NumberDetail>(
    `/content/numbers/${encodeURIComponent(number)}?course=${encodeURIComponent(course)}`,
    { token },
  );
}

// Правка контента из админки. Доступна редакторам (админ и помощники); ученику
// эндпоинты отвечают 403, поэтому кнопки ему и не показываем.

export interface Timecode {
  time: string;
  label: string;
}

/** Видео-разбор одной работы (блока грани) номера. Файл лежит в нашем хранилище,
 *  сюда приходит коротко живущая подписанная ссылка. */
export interface WorkVideo {
  id: string;
  number: string;
  gran_slug: string;
  video_url: string;
  timecodes: Timecode[];
}

/** Разборы всех работ номера: по одному на блок. */
export function getNumberVideos(
  course: string,
  number: string,
  token: string,
): Promise<WorkVideo[]> {
  return apiFetch<WorkVideo[]>(
    `/content/numbers/${encodeURIComponent(number)}/videos?course=${encodeURIComponent(course)}`,
    { token },
  );
}

/**
 * Завести или переписать разбор работы (редактор). Файл необязателен: без него
 * меняются только таймкоды, и сотни мегабайт заново не едут.
 *
 * Загрузка идёт XHR, а не fetch, ради `onProgress`: у fetch событий отдачи нет,
 * а разбор заливается минутами, и полоса прогресса тут не украшение.
 */
export function saveWorkVideo(
  draft: { number: string; gran_slug: string; timecodes: Timecode[]; file?: File | null },
  token: string,
  onProgress?: (percent: number) => void,
): Promise<WorkVideo> {
  const form = new FormData();
  form.append('number', draft.number);
  form.append('gran_slug', draft.gran_slug);
  form.append('timecodes', JSON.stringify(draft.timecodes));
  if (draft.file) form.append('file', draft.file);

  return new Promise<WorkVideo>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `${API_BASE}/content/videos`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let detail = xhr.statusText;
      try {
        const data: unknown = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as WorkVideo);
          return;
        }
        if (data && typeof data === 'object' && 'detail' in data) {
          detail = String((data as { detail: unknown }).detail);
        }
      } catch {
        /* не JSON — оставляем statusText */
      }
      reject(new ApiError(xhr.status, detail));
    };
    xhr.onerror = () => reject(new ApiError(0, 'Сеть оборвалась во время загрузки.'));
    xhr.send(form);
  });
}

/** Убрать разбор работы (админ). */
export function deleteWorkVideo(number: string, block: string, token: string): Promise<void> {
  return apiFetch<void>(
    `/content/videos?number=${encodeURIComponent(number)}&block=${encodeURIComponent(block)}`,
    { method: 'DELETE', token },
  );
}

/**
 * Как устроен номер — считается бэкендом по его собственным задачам. Админка
 * строит по нему форму, и он же валидирует запись: у номеров разная структура
 * (у №1 к каждому условию иллюстрация, у №27 скриншоты и по два файла входных
 * данных, у №5 ни того ни другого).
 */
export interface NumberTemplate {
  number: string;
  tasks: number;
  /** Как оформлено большинство задач номера: форма ставит это по умолчанию. */
  condition: 'text' | 'image';
  allows_text: boolean;
  allows_image: boolean;
  allows_figure: boolean;
  allows_file: boolean;
  allows_file_b: boolean;
  /** Расширения приложенных файлов, которые в номере уже встречаются. */
  file_suffixes: string[];
}

/** Шаблон номера (только редактору). */
export function getNumberTemplate(number: string, token: string): Promise<NumberTemplate> {
  return apiFetch<NumberTemplate>(`/content/numbers/${encodeURIComponent(number)}/template`, {
    token,
  });
}

/** Задачи без ответа — «дыры» для редактора. Открыт только админу и помощникам. */
export function getTasksWithoutAnswer(token: string): Promise<ContentTask[]> {
  return apiFetch<ContentTask[]>('/content/tasks/without-answer', { token });
}

/** Поправить ответ задачи. Пустая строка стирает ответ («пока не известен»). */
export function updateTaskAnswer(
  taskId: string,
  answer: string,
  token: string,
): Promise<ContentTask> {
  return apiFetch<ContentTask>('/content/tasks/answer', {
    method: 'PATCH',
    body: { task_id: taskId, answer },
    token,
  });
}

/** Черновик новой задачи грани NEW. Условие приходит либо картинкой, либо
 *  текстом: что именно, подсказывает сам номер (см. `numberTemplate`). */
export interface NewTaskDraft {
  /** Блок грани: существующий слаг или новый, который заведём этой задачей. */
  granSlug: string;
  answer?: string;
  bodyText?: string;
  image?: File | null;
  figure?: File | null;
}

/** Добавить задачу в грань NEW номера. Подномер бэкенд выбирает сам. */
export function createNewTask(
  number: string,
  draft: NewTaskDraft,
  token: string,
): Promise<ContentTask> {
  const form = new FormData();
  form.append('gran_slug', draft.granSlug);
  form.append('answer', draft.answer ?? '');
  form.append('body_text', draft.bodyText ?? '');
  if (draft.image) form.append('image', draft.image);
  if (draft.figure) form.append('figure', draft.figure);
  return apiUpload<ContentTask>(
    `/content/numbers/${encodeURIComponent(number)}/tasks`,
    form,
    token,
    {
      method: 'POST',
    },
  );
}

/** Какой из приложенных файлов задачи меняем: основной или второй вариант. */
export type FileSlot = 'a' | 'b';

/** Переписать условие задачи (расшифровка скриншота в markdown). Пустая строка
 *  возвращает условие к картинке. */
export function updateTaskBody(
  taskId: string,
  bodyText: string,
  token: string,
): Promise<ContentTask> {
  return apiFetch<ContentTask>('/content/tasks/body', {
    method: 'PATCH',
    body: { task_id: taskId, body_text: bodyText },
    token,
  });
}

/** Снять приложенный файл (админ): объект удаляется из хранилища. */
export function detachTaskFile(
  taskId: string,
  slot: FileSlot,
  token: string,
): Promise<ContentTask> {
  return apiFetch<ContentTask>(
    `/content/tasks/file?task_id=${encodeURIComponent(taskId)}&slot=${slot}`,
    { method: 'DELETE', token },
  );
}

/** Заменить приложенный файл с входными данными. */
export function replaceTaskFile(
  taskId: string,
  slot: FileSlot,
  file: File,
  token: string,
): Promise<ContentTask> {
  const form = new FormData();
  form.append('task_id', taskId);
  form.append('slot', slot);
  form.append('file', file);
  return apiUpload<ContentTask>('/content/tasks/file', form, token);
}
