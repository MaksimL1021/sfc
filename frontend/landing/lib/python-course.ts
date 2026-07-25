/**
 * Оглавление курса «Python с нуля» — источник двухуровневой навигации на странице
 * /learn/[courseId]/python. Модель ровно два уровня: БЛОК → ПОДБЛОК. Порядок в
 * массивах = порядок прохождения; нумерация подблока (X.Y) выводится из позиции,
 * руками её держать не нужно.
 *
 * Плейсхолдер оглавления, пока курс-сервис не отдаёт реальную программу (как и
 * plan-data / numbers-data). Отдельная модель от PY_SUBBLOCKS в plan-data: там
 * Python вплетён в маршрут по сложности номеров, здесь — самостоятельная программа
 * курса по порядку тем. Длинного тире в названиях нет (копирайт сайта: заменено
 * двоеточием).
 */

export type PySubblock = {
  /** Стабильный id вида «3.5» (блок.подблок, 1-based). Ключ отметки «пройдено». */
  id: string;
  /** Номер подблока для показа, напр. «3.5». */
  num: string;
  title: string;
};

export type PyBlock = {
  /** Стабильный id блока «1».. «9» (1-based). */
  id: string;
  /** Номер блока для показа. */
  num: string;
  title: string;
  subblocks: PySubblock[];
};

/** Программа курса. Заголовки блоков/подблоков — из оглавления «Python с нуля». */
const OUTLINE: { title: string; items: string[] }[] = [
  {
    title: 'Введение',
    items: ['Прежде чем начать', 'Что такое Python'],
  },
  {
    title: 'Переменные и ввод-вывод данных',
    items: ['Ввод и вывод данных', 'Переменные и присваивание'],
  },
  {
    title: 'Базовые типы данных',
    items: [
      'Логический тип: bool',
      'Целые числа: int',
      'Вещественные числа: float',
      'Строки: str',
      'Форматные строки',
      'Определение типа данных',
      'Преобразование типов',
      'Арифметические операции',
    ],
  },
  {
    title: 'Условные и логические операторы',
    items: [
      'Логические операторы',
      'Условный оператор',
      'Каскадные и вложенные условные конструкции',
    ],
  },
  {
    title: 'Циклы for и while',
    items: ['Цикл for', 'Цикл while', 'Вложенные циклы'],
  },
  {
    title: 'Коллекции',
    items: ['Списки', 'Кортежи', 'Множества', 'Словари'],
  },
  {
    title: 'Функции',
    items: [
      'Функции. Области видимости. Передача параметров в функции',
      'Позиционные и именованные аргументы',
      'Функции высших порядков',
      'Лямбда-функции',
      'Рекурсия',
    ],
  },
  {
    title: 'Работа с файлами',
    items: ['Открытие и чтение файлов'],
  },
  {
    title: 'Работа с библиотеками',
    items: ['Импорт модулей', 'Стандартная библиотека', 'Сторонние библиотеки'],
  },
];

/** Программа с проставленными id/номерами (X, X.Y) — единственный экспорт-источник. */
export const PYTHON_COURSE: PyBlock[] = OUTLINE.map((block, bi) => {
  const num = String(bi + 1);
  return {
    id: num,
    num,
    title: block.title,
    subblocks: block.items.map((title, si) => {
      const sub = `${num}.${si + 1}`;
      return { id: sub, num: sub, title };
    }),
  };
});

/** Все id подблоков (для тоталов прогресса). */
export function allSubblockIds(): string[] {
  return PYTHON_COURSE.flatMap((b) => b.subblocks.map((s) => s.id));
}

/** Сколько подблоков блока отмечено пройденными. */
export function blockDoneCount(block: PyBlock, done: ReadonlySet<string>): number {
  return block.subblocks.reduce((n, s) => n + (done.has(s.id) ? 1 : 0), 0);
}

/** Блок «пройден» = отмечены ВСЕ его подблоки (тогда галочка на блоке ставится
 * автоматически). Пустой блок пройденным не считаем. */
export function isBlockComplete(block: PyBlock, done: ReadonlySet<string>): boolean {
  return block.subblocks.length > 0 && blockDoneCount(block, done) === block.subblocks.length;
}
