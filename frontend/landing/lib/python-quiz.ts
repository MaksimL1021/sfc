/**
 * Тестовые задачи к параграфам курса «Python с нуля»: блок «Задачи» в конце
 * параграфа на /learn/[courseId]/python (PyQuiz.tsx) и счётчик «задачи n/k» под
 * подглавой в «Содержании».
 *
 * Файл СГЕНЕРИРОВАН скриптом scripts/build-python-quiz.mjs из банка
 * scripts/python-quiz.md — руками не редактировать, править md и пересобирать.
 * Пока это заглушка до базы: задачи живут в коде, решённые не сохраняются.
 *
 * Ключ — id подблока из `python-course.ts`. Тип задачи: `single` (один правильный
 * вариант), `multi` (правильных может быть несколько), `input` (ответ вписывается,
 * сравнивается с `answer`), `code` (ученик пишет программу, она прогоняется на
 * `tests` в браузере). `prompt` и тексты вариантов — markdown.
 */

export type PyQuizOption = { text: string; correct: boolean };

/** Тест задачи «код»: ввод на stdin и ожидаемый вывод; `example` показывается в условии. */
export type PyQuizTest = { input: string; output: string; example: boolean };

export type PyQuizTask = {
  /** Стабильный id вида «2.1-3» (подблок-номер задачи). */
  id: string;
  kind: 'single' | 'multi' | 'input' | 'code';
  prompt: string;
  options?: PyQuizOption[];
  answer?: string;
  tests?: PyQuizTest[];
};

export const PYTHON_QUIZ: Record<string, PyQuizTask[]> = {
  '2.1': [
    {
      id: '2.1-1',
      kind: 'single',
      prompt: 'Что такое переменная в Python?',
      options: [
        {
          text: 'Именованная ссылка на объект, который хранится в памяти',
          correct: true,
        },
        {
          text: 'Сам объект, записанный в память компьютера',
          correct: false,
        },
        {
          text: 'Команда, которая выводит значение на экран',
          correct: false,
        },
        {
          text: 'Математическое равенство двух значений',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-2',
      kind: 'single',
      prompt: 'Что означает знак `=` в строке `x = 5`?',
      options: [
        {
          text: 'Проверку, равно ли `x` пяти',
          correct: false,
        },
        {
          text: 'Присваивание: имя `x` начинает ссылаться на число 5',
          correct: true,
        },
        {
          text: 'Математическое равенство, как в уравнении',
          correct: false,
        },
        {
          text: 'Вывод числа 5 на экран',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-3',
      kind: 'multi',
      prompt: 'Какие имена можно использовать для переменных в Python?',
      options: [
        {
          text: '`age`',
          correct: true,
        },
        {
          text: '`full_name`',
          correct: true,
        },
        {
          text: '`num2`',
          correct: true,
        },
        {
          text: '`_count`',
          correct: true,
        },
        {
          text: '`2num`',
          correct: false,
        },
        {
          text: '`my name`',
          correct: false,
        },
        {
          text: '`for`',
          correct: false,
        },
        {
          text: '`full-name`',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-4',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nx = 3\n# x = 10\nprint(x)\n```',
      options: [
        {
          text: '3',
          correct: true,
        },
        {
          text: '10',
          correct: false,
        },
        {
          text: '13',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-5',
      kind: 'input',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\nlanguage = 'Python'\nlanguage = 'Pascal'\nprint(language)\n```",
      answer: 'Pascal',
    },
    {
      id: '2.1-6',
      kind: 'input',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\na = 'C++'\nb = 'Python'\nc = 'Java'\nc = b\na = c\nprint(a)\n```",
      answer: 'Python',
    },
    {
      id: '2.1-7',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nScore = 10\nscore = 20\nprint(Score)\n```',
      options: [
        {
          text: '10',
          correct: true,
        },
        {
          text: '20',
          correct: false,
        },
        {
          text: '30',
          correct: false,
        },
        {
          text: 'Ошибку: переменная `Score` уже существует',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-8',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nx, y, z = 5, 7, 3\nprint(y)\n```',
      options: [
        {
          text: '5',
          correct: false,
        },
        {
          text: '7',
          correct: true,
        },
        {
          text: '3',
          correct: false,
        },
        {
          text: '5 7 3',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-9',
      kind: 'multi',
      prompt: 'Какие строки кода создают три переменные `a`, `b` и `c`, каждая из которых равна 0?',
      options: [
        {
          text: '`a = b = c = 0`',
          correct: true,
        },
        {
          text: '`a, b, c = 0, 0, 0`',
          correct: true,
        },
        {
          text: '`a b c = 0`',
          correct: false,
        },
        {
          text: '`a, b, c = 0`',
          correct: false,
        },
        {
          text: '`a = 0, b = 0, c = 0`',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 6\nb = 2\nc = a + b\nc = c * 2\na = b\nb = c - a\nprint(a + b)\n```',
      answer: '16',
    },
    {
      id: '2.1-11',
      kind: 'single',
      prompt: 'Почему строка `in = 20` приводит к ошибке?',
      options: [
        {
          text: 'Имя переменной слишком короткое',
          correct: false,
        },
        {
          text: 'Имя переменной начинается с цифры',
          correct: false,
        },
        {
          text: '`in` это служебное слово Python, его нельзя использовать как имя',
          correct: true,
        },
        {
          text: 'Число 20 нельзя присвоить переменной',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-12',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Python различает заглавные и строчные буквы в именах переменных',
          correct: true,
        },
        {
          text: '`var` и `Var` это одна и та же переменная',
          correct: false,
        },
        {
          text: 'Имя переменной может начинаться со знака подчёркивания',
          correct: true,
        },
        {
          text: 'Интерпретатор выполняет текст, написанный после знака `#`',
          correct: false,
        },
        {
          text: 'При множественном присваивании имён слева и значений справа должно быть поровну',
          correct: true,
        },
      ],
    },
    {
      id: '2.1-13',
      kind: 'code',
      prompt:
        'Пробная задача (заглушка, проверяем, как работает решение с кодом). Программа получает на вход два слова, каждое на отдельной строке. Сохраните их в переменные `a` и `b`, поменяйте значения местами множественным присваиванием и выведите сначала `a`, потом `b`, каждое на отдельной строке.\n\nПрочитать строку можно так: `a = input()`.',
      tests: [
        {
          input: 'кот\nпёс',
          output: 'пёс\nкот',
          example: true,
        },
        {
          input: 'Python\nрулит',
          output: 'рулит\nPython',
          example: true,
        },
        {
          input: '1\n2',
          output: '2\n1',
          example: false,
        },
        {
          input: 'сине море\nясно солнце',
          output: 'ясно солнце\nсине море',
          example: false,
        },
      ],
    },
  ],
  '2.2': [
    {
      id: '2.2-1',
      kind: 'single',
      prompt: 'Как называются значения, которые передаются функции `print()` в скобках?',
      options: [
        {
          text: 'Параметры вывода',
          correct: false,
        },
        {
          text: 'Аргументы',
          correct: true,
        },
        {
          text: 'Переменные цикла',
          correct: false,
        },
        {
          text: 'Приглашения',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-2',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("One Shot")\n```',
      options: [
        {
          text: 'One Shot',
          correct: true,
        },
        {
          text: '"One Shot"',
          correct: false,
        },
        {
          text: "'One Shot'",
          correct: false,
        },
        {
          text: 'OneShot',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-3',
      kind: 'single',
      prompt: "Что покажет приведённый ниже код?\n\n```python\nprint('Hello, it's me!')\n```",
      options: [
        {
          text: "Hello, it's me!",
          correct: false,
        },
        {
          text: "'Hello, it's me!'",
          correct: false,
        },
        {
          text: 'Hello, it',
          correct: false,
        },
        {
          text: 'Ошибку: строка закрывается раньше, на апострофе внутри текста',
          correct: true,
        },
      ],
    },
    {
      id: '2.2-4',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nx = 15\ny = 5\nprint(x * y - 10)\n```',
      answer: '65',
    },
    {
      id: '2.2-5',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nname = "Suetolog"\nsurname = "Pupkin"\nprint(name, surname)\n```',
      options: [
        {
          text: 'SuetologPupkin',
          correct: false,
        },
        {
          text: 'Suetolog Pupkin',
          correct: true,
        },
        {
          text: 'Suetolog, Pupkin',
          correct: false,
        },
        {
          text: 'name surname',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-6',
      kind: 'multi',
      prompt: 'Какие строки кода выведут на экран текст `Привет мир`?',
      options: [
        {
          text: '`print("Привет мир")`',
          correct: true,
        },
        {
          text: "`print('Привет мир')`",
          correct: true,
        },
        {
          text: '`print("Привет", "мир")`',
          correct: true,
        },
        {
          text: '`print(Привет мир)`',
          correct: false,
        },
        {
          text: '`print("Привет" + "мир")`',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-7',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = input()\nb = input()\nc = input()\nprint(c, a, b)\n```\n\n```pyin\nПермь\nКазань\nСочи\n```',
      options: [
        {
          text: 'Пермь Казань Сочи',
          correct: false,
        },
        {
          text: 'Сочи Пермь Казань',
          correct: true,
        },
        {
          text: 'c a b',
          correct: false,
        },
        {
          text: 'СочиПермьКазань',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-8',
      kind: 'single',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\na = \"Don't worry\"\nb = 'Be happy'\nprint('a')\n```",
      options: [
        {
          text: "Don't worry",
          correct: false,
        },
        {
          text: 'a',
          correct: true,
        },
        {
          text: "'a'",
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-9',
      kind: 'single',
      prompt:
        'Пользователь ввёл с клавиатуры `5` в ответ на `x = input()`. Что окажется в переменной `x`?',
      options: [
        {
          text: 'Число 5',
          correct: false,
        },
        {
          text: 'Строка `"5"`',
          correct: true,
        },
        {
          text: 'Ничего, `input()` не принимает цифры',
          correct: false,
        },
        {
          text: 'Число 5.0',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 10\nb = 40\nprint(a, b, a + b)\n```',
      answer: '10 40 50',
    },
    {
      id: '2.2-11',
      kind: 'multi',
      prompt: 'Выберите верные утверждения о функции `input()`.',
      options: [
        {
          text: 'Останавливает программу и ждёт, пока пользователь что-то введёт и нажмёт Enter',
          correct: true,
        },
        {
          text: 'Всегда возвращает строку',
          correct: true,
        },
        {
          text: 'Текст в скобках, например `input("Как тебя зовут? ")`, выводится на экран как приглашение к вводу',
          correct: true,
        },
        {
          text: 'Текст приглашения тоже попадает в переменную вместе с ответом пользователя',
          correct: false,
        },
        {
          text: 'Если пользователь введёт цифры, `input()` вернёт число',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-12',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nprint(1)\nprint(2, 3)\nprint("4 5 6")\nprint(7 + 8)\n```',
      answer: '4',
    },
  ],
  '3.1': [
    {
      id: '3.1-1',
      kind: 'single',
      prompt: 'Что такое тип данных?',
      options: [
        {
          text: 'Вид значения, от которого зависит, что с этим значением можно делать',
          correct: true,
        },
        {
          text: 'Имя переменной',
          correct: false,
        },
        {
          text: 'Количество символов в значении',
          correct: false,
        },
        {
          text: 'Способ вывести значение на экран',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-2',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(type(3.14))\n```',
      options: [
        {
          text: "`<class 'int'>`",
          correct: false,
        },
        {
          text: "`<class 'float'>`",
          correct: true,
        },
        {
          text: "`<class 'str'>`",
          correct: false,
        },
        {
          text: '`3.14`',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-3',
      kind: 'multi',
      prompt: 'Какие из значений являются строками (`str`)?',
      options: [
        {
          text: '`"15"`',
          correct: true,
        },
        {
          text: '`""`',
          correct: true,
        },
        {
          text: '`"True"`',
          correct: true,
        },
        {
          text: '`15`',
          correct: false,
        },
        {
          text: '`2.0`',
          correct: false,
        },
        {
          text: '`True`',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-4',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\njars = 15\njars = "Пятнадцать"\nprint(jars + 10)\n```',
      options: [
        {
          text: '25',
          correct: false,
        },
        {
          text: 'Пятнадцать10',
          correct: false,
        },
        {
          text: '1510',
          correct: false,
        },
        {
          text: 'Ошибку `TypeError`: строку нельзя сложить с числом',
          correct: true,
        },
      ],
    },
    {
      id: '3.1-5',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(type("2026"))\n```',
      answer: "<class 'str'>",
    },
    {
      id: '3.1-6',
      kind: 'single',
      prompt: 'Как Python узнаёт тип значения?',
      options: [
        {
          text: 'Тип нужно указывать вручную перед каждой переменной',
          correct: false,
        },
        {
          text: 'Определяет сам, по тому, как значение записано',
          correct: true,
        },
        {
          text: 'По имени переменной',
          correct: false,
        },
        {
          text: 'Спрашивает у пользователя при запуске',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-7',
      kind: 'multi',
      prompt: 'Какие из значений имеют тип `int`?',
      options: [
        {
          text: '`15`',
          correct: true,
        },
        {
          text: '`-3`',
          correct: true,
        },
        {
          text: '`0`',
          correct: true,
        },
        {
          text: '`2.0`',
          correct: false,
        },
        {
          text: '`"7"`',
          correct: false,
        },
        {
          text: '`3.14`',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nage = 17\nage = "семнадцать"\nprint(type(age))\n```',
      options: [
        {
          text: "`<class 'int'>`",
          correct: false,
        },
        {
          text: "`<class 'str'>`",
          correct: true,
        },
        {
          text: 'Ошибку: у переменной нельзя менять тип',
          correct: false,
        },
        {
          text: "`<class 'int'>` и `<class 'str'>`",
          correct: false,
        },
      ],
    },
    {
      id: '3.1-9',
      kind: 'single',
      prompt: 'От какого английского слова происходит название типа `int`?',
      options: [
        {
          text: 'interest',
          correct: false,
        },
        {
          text: 'interval',
          correct: false,
        },
        {
          text: 'integer',
          correct: true,
        },
        {
          text: 'input',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-10',
      kind: 'input',
      prompt:
        'Сколько значений из списка ниже имеют тип `float`?\n\n`3.14`, `-0.5`, `2.0`, `2`, `"2.5"`',
      answer: '3',
    },
    {
      id: '3.1-11',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Тип есть у значения, а переменная указывает на значение, которое ей присвоили последним',
          correct: true,
        },
        {
          text: 'Знак `+` у чисел означает сложение, а у строк склеивание',
          correct: true,
        },
        {
          text: 'Если в выражении встретились число и строка, Python сам угадает, что имелось в виду',
          correct: false,
        },
        {
          text: 'Тип `bool` назван в честь математика Джорджа Буля',
          correct: true,
        },
        {
          text: '`"2026"` это число, потому что состоит из одних цифр',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-12',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nx = 5\nx = "5"\nx = 5.0\nprint(type(x))\n```',
      answer: "<class 'float'>",
    },
  ],
  '3.2': [
    {
      id: '3.2-1',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(10 / 2)\n```',
      options: [
        {
          text: '5',
          correct: false,
        },
        {
          text: '5.0',
          correct: true,
        },
        {
          text: '0',
          correct: false,
        },
        {
          text: '2',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-2',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(17 // 5, 17 % 5)\n```',
      answer: '3 2',
    },
    {
      id: '3.2-3',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(2 + 3 * 4)\n```',
      options: [
        {
          text: '20',
          correct: false,
        },
        {
          text: '14',
          correct: true,
        },
        {
          text: '24',
          correct: false,
        },
        {
          text: '9',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-4',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(2 * 3 ** 2 - 1)\n```',
      options: [
        {
          text: '35',
          correct: false,
        },
        {
          text: '11',
          correct: false,
        },
        {
          text: '17',
          correct: true,
        },
        {
          text: '25',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-5',
      kind: 'multi',
      prompt: 'Результат каких выражений имеет тип `float`?',
      options: [
        {
          text: '`10 / 2`',
          correct: true,
        },
        {
          text: '`3 + 0.5`',
          correct: true,
        },
        {
          text: '`4 * 1.0`',
          correct: true,
        },
        {
          text: '`7 // 2`',
          correct: false,
        },
        {
          text: '`2 ** 3`',
          correct: false,
        },
        {
          text: '`9 % 4`',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-6',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nn = 2026\nprint(n % 10 + n // 10)\n```',
      answer: '208',
    },
    {
      id: '3.2-7',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nmillion = 1_000_000\nprint(million)\n```',
      options: [
        {
          text: '1_000_000',
          correct: false,
        },
        {
          text: '1000000',
          correct: true,
        },
        {
          text: '1 000 000',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-8',
      kind: 'single',
      prompt: 'Как в Python правильно записать число «три целых четырнадцать сотых»?',
      options: [
        {
          text: '`3,14`',
          correct: false,
        },
        {
          text: '`3.14`',
          correct: true,
        },
        {
          text: '`3 14`',
          correct: false,
        },
        {
          text: '`"3.14"`',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-9',
      kind: 'multi',
      prompt: 'Какие условия верно проверяют, что целое число `n` чётное?',
      options: [
        {
          text: '`n % 2 == 0`',
          correct: true,
        },
        {
          text: '`n % 2 != 1`',
          correct: true,
        },
        {
          text: '`n // 2 == 0`',
          correct: false,
        },
        {
          text: '`n / 2 == 0`',
          correct: false,
        },
        {
          text: '`n % 2 == 1`',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 17 // (23 % 7)\nb = 34 % a * 5 - 29 % 4 * 3\nprint(a + b)\n```',
      answer: '15',
    },
    {
      id: '3.2-11',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(0.1 + 0.2)\n```',
      options: [
        {
          text: '0.3',
          correct: false,
        },
        {
          text: '0.30000000000000004',
          correct: true,
        },
        {
          text: '0.03',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-12',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint((2 + 3) ** 2 // 4)\n```',
      answer: '6',
    },
    {
      id: '3.2-13',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(-10 ** 2)\n```',
      options: [
        {
          text: '100',
          correct: false,
        },
        {
          text: '-100',
          correct: true,
        },
        {
          text: '20',
          correct: false,
        },
        {
          text: '-20',
          correct: false,
        },
      ],
    },
  ],
  '3.3': [
    {
      id: '3.3-1',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nword = "пере" + "мен" + "ная"\nprint(word)\n```',
      options: [
        {
          text: 'переменная',
          correct: true,
        },
        {
          text: 'пере мен ная',
          correct: false,
        },
        {
          text: '"пере" + "мен" + "ная"',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-2',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("ха" * 3)\n```',
      answer: 'хахаха',
    },
    {
      id: '3.3-3',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nname = "Маша"\nprint("Привет," + name + "!")\n```',
      options: [
        {
          text: 'Привет, Маша!',
          correct: false,
        },
        {
          text: 'Привет,Маша!',
          correct: true,
        },
        {
          text: 'Привет, Маша !',
          correct: false,
        },
        {
          text: 'Привет,name!',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-4',
      kind: 'multi',
      prompt: 'Какие из записей являются корректными строками?',
      options: [
        {
          text: '`"Маша"`',
          correct: true,
        },
        {
          text: "`'Москва'`",
          correct: true,
        },
        {
          text: '`""`',
          correct: true,
        },
        {
          text: '`" "`',
          correct: true,
        },
        {
          text: '`"Москва\'`',
          correct: false,
        },
        {
          text: '`Москва`',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-5',
      kind: 'input',
      prompt: "Что покажет приведённый ниже код?\n\n```python\nprint(('ка' + 'р' * 3) * 2)\n```",
      answer: 'каррркаррр',
    },
    {
      id: '3.3-6',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("10" + "5")\n```',
      options: [
        {
          text: '15',
          correct: false,
        },
        {
          text: '105',
          correct: true,
        },
        {
          text: '10 5',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-7',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("5" * 3)\n```',
      options: [
        {
          text: '15',
          correct: false,
        },
        {
          text: '555',
          correct: true,
        },
        {
          text: '5 5 5',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-8',
      kind: 'multi',
      prompt: 'Какие выражения приведут к ошибке?',
      options: [
        {
          text: '`"abc" - "c"`',
          correct: true,
        },
        {
          text: '`"abc" / 2`',
          correct: true,
        },
        {
          text: '`"abc" + 5`',
          correct: true,
        },
        {
          text: '`"abc" * 2`',
          correct: false,
        },
        {
          text: '`"a" + "b"`',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-9',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ns = "да"\ns = s + "нет"\ns = s + "да"\nprint(s)\n```',
      answer: 'данетда',
    },
    {
      id: '3.3-10',
      kind: 'single',
      prompt: 'Сколько символов в строке `""`?',
      options: [
        {
          text: '0',
          correct: true,
        },
        {
          text: '1',
          correct: false,
        },
        {
          text: '2',
          correct: false,
        },
        {
          text: 'Это не строка',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-11',
      kind: 'input',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\nstr1 = '1'\nstr2 = str1 + '2' + str1\nstr3 = str2 + '3' + str2\nprint(str3)\n```",
      answer: '1213121',
    },
    {
      id: '3.3-12',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Открывающая и закрывающая кавычки строки должны быть одинаковыми',
          correct: true,
        },
        {
          text: 'При склеивании строк через `+` между ними автоматически ставится пробел',
          correct: false,
        },
        {
          text: 'Строку можно умножить на целое число, и она повторится столько раз',
          correct: true,
        },
        {
          text: '`" "` и `""` это одна и та же строка',
          correct: false,
        },
        {
          text: '`"2026"` это строка, а не число',
          correct: true,
        },
      ],
    },
  ],
  '3.4': [
    {
      id: '3.4-1',
      kind: 'single',
      prompt: 'Сколько значений у типа `bool`?',
      options: [
        {
          text: 'Одно',
          correct: false,
        },
        {
          text: 'Два',
          correct: true,
        },
        {
          text: 'Три',
          correct: false,
        },
        {
          text: 'Сколько угодно',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-2',
      kind: 'multi',
      prompt: 'Какие записи являются значениями типа `bool`?',
      options: [
        {
          text: '`True`',
          correct: true,
        },
        {
          text: '`False`',
          correct: true,
        },
        {
          text: '`true`',
          correct: false,
        },
        {
          text: '`"True"`',
          correct: false,
        },
        {
          text: '`FALSE`',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-3',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(5 > 3)\n```',
      options: [
        {
          text: 'True',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: '5',
          correct: false,
        },
        {
          text: '2',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-4',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nage = 17\nis_adult = age >= 18\nprint(is_adult)\n```',
      options: [
        {
          text: 'True',
          correct: false,
        },
        {
          text: 'False',
          correct: true,
        },
        {
          text: '17',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-5',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(10 == 10)\n```',
      answer: 'True',
    },
    {
      id: '3.4-6',
      kind: 'single',
      prompt: 'Чем отличаются `=` и `==`?',
      options: [
        {
          text: 'Ничем, это два способа записать одно и то же',
          correct: false,
        },
        {
          text: '`=` присваивает значение, а `==` проверяет, равны ли значения',
          correct: true,
        },
        {
          text: '`=` проверяет равенство, а `==` присваивает значение',
          correct: false,
        },
        {
          text: '`==` используется только для строк',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-7',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(type("True"))\n```',
      options: [
        {
          text: "`<class 'bool'>`",
          correct: false,
        },
        {
          text: "`<class 'str'>`",
          correct: true,
        },
        {
          text: '`True`',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-8',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nx = 7\nprint(x * 2 > 15)\n```',
      answer: 'False',
    },
    {
      id: '3.4-9',
      kind: 'multi',
      prompt: 'Какие выражения дают `True`?',
      options: [
        {
          text: '`5 > 3`',
          correct: true,
        },
        {
          text: '`10 == 10`',
          correct: true,
        },
        {
          text: '`3 >= 3`',
          correct: true,
        },
        {
          text: '`5 < 3`',
          correct: false,
        },
        {
          text: '`2 == 3`',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-10',
      kind: 'single',
      prompt: 'Что произойдёт при выполнении строки `is_ready = true`?',
      options: [
        {
          text: 'В переменную запишется `True`',
          correct: false,
        },
        {
          text: 'В переменную запишется строка `"true"`',
          correct: false,
        },
        {
          text: 'Ошибка: Python не знает слова `true` с маленькой буквы',
          correct: true,
        },
        {
          text: 'В переменную запишется `False`',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-11',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 4\nb = a + 1\nprint(b == 5)\n```',
      answer: 'True',
    },
    {
      id: '3.4-12',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: '`True` и `False` пишутся с заглавной буквы и без кавычек',
          correct: true,
        },
        {
          text: 'Результат сравнения можно сохранить в переменную',
          correct: true,
        },
        {
          text: 'Логические значения нужны, чтобы программа могла принимать решения',
          correct: true,
        },
        {
          text: '`"False"` в кавычках тоже логическое значение',
          correct: false,
        },
        {
          text: 'Один знак `=` проверяет, равны ли значения',
          correct: false,
        },
      ],
    },
  ],
  '3.5': [
    {
      id: '3.5-1',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = "100"\nb = "500"\nprint(a + b)\n```',
      options: [
        {
          text: '600',
          correct: false,
        },
        {
          text: '100500',
          correct: true,
        },
        {
          text: '100 500',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-2',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(int("100") + int("500"))\n```',
      answer: '600',
    },
    {
      id: '3.5-3',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(int(3.9))\n```',
      options: [
        {
          text: '3',
          correct: true,
        },
        {
          text: '4',
          correct: false,
        },
        {
          text: '3.9',
          correct: false,
        },
        {
          text: '3.0',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-4',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(int("3.5"))\n```',
      options: [
        {
          text: '3',
          correct: false,
        },
        {
          text: '4',
          correct: false,
        },
        {
          text: '3.5',
          correct: false,
        },
        {
          text: 'Ошибку `ValueError`',
          correct: true,
        },
      ],
    },
    {
      id: '3.5-5',
      kind: 'multi',
      prompt: 'Какие выражения дают `False`?',
      options: [
        {
          text: '`bool(0)`',
          correct: true,
        },
        {
          text: '`bool("")`',
          correct: true,
        },
        {
          text: '`bool("0")`',
          correct: false,
        },
        {
          text: '`bool(42)`',
          correct: false,
        },
        {
          text: '`bool(" ")`',
          correct: false,
        },
        {
          text: '`bool(-1)`',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-6',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nprice = float("2.5")\nprint(price * 2)\n```',
      answer: '5.0',
    },
    {
      id: '3.5-7',
      kind: 'single',
      prompt: 'Какая строка считывает с клавиатуры целое число в переменную `n`?',
      options: [
        {
          text: '`n = int(input())`',
          correct: true,
        },
        {
          text: '`n = input(int())`',
          correct: false,
        },
        {
          text: '`n = input()`',
          correct: false,
        },
        {
          text: '`n = int(input)`',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nscore = 100\nprint("Мой балл на ЕГЭ: " + score)\n```',
      options: [
        {
          text: 'Мой балл на ЕГЭ: 100',
          correct: false,
        },
        {
          text: 'Мой балл на ЕГЭ:100',
          correct: false,
        },
        {
          text: 'Ошибку `TypeError`',
          correct: true,
        },
        {
          text: 'Мой балл на ЕГЭ: score',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-9',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nnum1 = 32\nnum2 = 33\nprint(str(num1) + str(num2))\n```',
      answer: '3233',
    },
    {
      id: '3.5-10',
      kind: 'multi',
      prompt: 'Какие вызовы приведут к ошибке?',
      options: [
        {
          text: '`int("123abc")`',
          correct: true,
        },
        {
          text: '`int("3.5")`',
          correct: true,
        },
        {
          text: '`float("5 + 5")`',
          correct: true,
        },
        {
          text: '`int("42")`',
          correct: false,
        },
        {
          text: '`float("7")`',
          correct: false,
        },
        {
          text: '`int(-3.9)`',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-11',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = "7"\nint(a)\nprint(type(a))\n```',
      options: [
        {
          text: "`<class 'int'>`",
          correct: false,
        },
        {
          text: "`<class 'str'>`",
          correct: true,
        },
        {
          text: '`7`',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-12',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = input()\nb = input()\nprint(a + b)\n```\n\n```pyin\n2\n3\n```',
      answer: '23',
    },
    {
      id: '3.5-13',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(float(7), int(-3.9))\n```',
      options: [
        {
          text: '7.0 -3',
          correct: true,
        },
        {
          text: '7 -4',
          correct: false,
        },
        {
          text: '7.0 -4',
          correct: false,
        },
        {
          text: '7 -3.9',
          correct: false,
        },
      ],
    },
  ],
  '4.1': [
    {
      id: '4.1-1',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 40\nif a > 50:\n    print("введенное число больше 50")\n```',
      options: [
        {
          text: 'введенное число больше 50',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-2',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nlanguage = "english"\nif language == "english":\n    print("Hello")\nprint("End")\n```',
      options: [
        {
          text: 'Только Hello',
          correct: false,
        },
        {
          text: 'Только End',
          correct: false,
        },
        {
          text: 'Hello, а на следующей строке End',
          correct: true,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-3',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nlanguage = "russian"\nif language == "english":\n    print("Hello")\nelse:\n    print("Привет")\nprint("End")\n```',
      options: [
        {
          text: 'Hello, а на следующей строке End',
          correct: false,
        },
        {
          text: 'Привет, а на следующей строке End',
          correct: true,
        },
        {
          text: 'Только Привет',
          correct: false,
        },
        {
          text: 'Hello, Привет и End, каждое с новой строки',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-4',
      kind: 'multi',
      prompt: 'Какие из операторов сравнения есть в Python?',
      options: [
        {
          text: '`>=`',
          correct: true,
        },
        {
          text: '`!=`',
          correct: true,
        },
        {
          text: '`==`',
          correct: true,
        },
        {
          text: '`=>`',
          correct: false,
        },
        {
          text: '`=<`',
          correct: false,
        },
        {
          text: '`<>`',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-5',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 10\nb = 20\nif a + b > 25:\n    print(a + b)\nelse:\n    print(a - b)\n```',
      answer: '30',
    },
    {
      id: '4.1-6',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nheight = 170\nif height > 160:\n    if height > 180:\n        print("Вы высокий")\n    else:\n        print("Вы среднего роста")\nelse:\n    print("Вы невысокий, но очень милый")\n```',
      options: [
        {
          text: 'Вы высокий',
          correct: false,
        },
        {
          text: 'Вы среднего роста',
          correct: true,
        },
        {
          text: 'Вы невысокий, но очень милый',
          correct: false,
        },
        {
          text: 'Вы среднего роста, а на следующей строке Вы невысокий, но очень милый',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-7',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nscore = 85\nif score >= 80:\n    print("Отлично")\nif score >= 60:\n    print("Хорошо")\nif score >= 40:\n    print("Удовлетворительно")\nelse:\n    print("Плохо")\n```',
      answer: '3',
    },
    {
      id: '4.1-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nscore = 85\nif score >= 80:\n    print("Отлично")\nelif score >= 60:\n    print("Хорошо")\nelif score >= 40:\n    print("Удовлетворительно")\nelse:\n    print("Плохо")\n```',
      options: [
        {
          text: 'Отлично',
          correct: true,
        },
        {
          text: 'Хорошо',
          correct: false,
        },
        {
          text: 'Отлично, Хорошо и Удовлетворительно, каждое с новой строки',
          correct: false,
        },
        {
          text: 'Плохо',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-9',
      kind: 'multi',
      prompt:
        'Какие сочетания блоков записаны корректно? Считайте, что условия и команды внутри блоков написаны правильно.',
      options: [
        {
          text: '`if`, затем `else`',
          correct: true,
        },
        {
          text: '`if` без `else`',
          correct: true,
        },
        {
          text: '`if`, затем несколько `elif`, затем `else`',
          correct: true,
        },
        {
          text: '`if`, затем несколько `elif` без `else`',
          correct: true,
        },
        {
          text: '`if`, затем `else`, затем `elif`',
          correct: false,
        },
        {
          text: '`elif` без `if` перед ним',
          correct: false,
        },
        {
          text: '`else` с условием, например `else x > 0:`',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-10',
      kind: 'single',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\nangle = 89\nif angle < 90:\n    print('Меньше 90')\nelif angle > 180:\n    print('Больше 180')\nelif angle < 270:\n    print('Меньше 270')\n```",
      options: [
        {
          text: 'Меньше 90',
          correct: true,
        },
        {
          text: 'Меньше 270',
          correct: false,
        },
        {
          text: 'Меньше 90, а на следующей строке Меньше 270',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-11',
      kind: 'input',
      prompt:
        "Сколько строк выведет приведённый ниже код?\n\n```python\nangle = 2\nif angle > 30:\n    print('Больше 30')\nelif angle < 60:\n    print('Меньше 60')\nif angle != 90:\n    print('Непрямой')\n```",
      answer: '2',
    },
    {
      id: '4.1-12',
      kind: 'single',
      prompt: 'К какому `if` относится `else` во вложенных условиях?',
      options: [
        {
          text: 'Всегда к самому первому `if` в программе',
          correct: false,
        },
        {
          text: 'К ближайшему `if` выше, независимо от отступов',
          correct: false,
        },
        {
          text: 'К тому `if`, который стоит с ним на одном уровне отступа',
          correct: true,
        },
        {
          text: 'Ко всем `if` сразу',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-13',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'В цепочке `if`, `elif`, `else` срабатывает не больше одной ветки',
          correct: true,
        },
        {
          text: '`else` в конце каскада обязателен',
          correct: false,
        },
        {
          text: 'По отступу Python понимает, какие команды относятся к условию',
          correct: true,
        },
        {
          text: 'В одном блоке можно смешивать пробелы и табуляцию',
          correct: false,
        },
        {
          text: 'В конце строки с `if` ставится двоеточие',
          correct: true,
        },
        {
          text: 'Арифметика в условии выполняется раньше сравнения',
          correct: true,
        },
      ],
    },
  ],
  '4.2': [
    {
      id: '4.2-1',
      kind: 'single',
      prompt: 'Когда выражение `a and b` равно `True`?',
      options: [
        {
          text: 'Когда верно хотя бы одно из условий',
          correct: false,
        },
        {
          text: 'Только когда верны оба условия',
          correct: true,
        },
        {
          text: 'Когда оба условия ложны',
          correct: false,
        },
        {
          text: 'Всегда',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-2',
      kind: 'single',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\ncity = 'Казань'\nprint(city == 'Казань' or city == 'Москва')\n```",
      options: [
        {
          text: 'True',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: 'Казань',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-3',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(True and not False)\n```',
      answer: 'True',
    },
    {
      id: '4.2-4',
      kind: 'multi',
      prompt: 'Какие выражения дают `True`?',
      options: [
        {
          text: '`True or False`',
          correct: true,
        },
        {
          text: '`not False`',
          correct: true,
        },
        {
          text: '`True and True`',
          correct: true,
        },
        {
          text: '`False and True`',
          correct: false,
        },
        {
          text: '`not True`',
          correct: false,
        },
        {
          text: '`False or False`',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-5',
      kind: 'single',
      prompt: 'В каком порядке Python выполняет логические операторы, если скобок нет?',
      options: [
        {
          text: '`and`, `or`, `not`',
          correct: false,
        },
        {
          text: 'Слева направо, как записано',
          correct: false,
        },
        {
          text: '`not`, `and`, `or`',
          correct: true,
        },
        {
          text: '`or`, `and`, `not`',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-6',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(True or False and False)\n```',
      options: [
        {
          text: 'True',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
        {
          text: 'None',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-7',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nmodel = int(input())\ncost = int(input())\nif model >= 16 and cost <= 100000:\n    print("Покупаем")\nelse:\n    print("Смотрим дальше")\n```\n\n```pyin\n15\n90000\n```',
      answer: 'Смотрим дальше',
    },
    {
      id: '4.2-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 5\nb = 23\nc = 5\nif a != b != c:\n    print("Все числа различны")\nelse:\n    print("Не все числа различны")\n```',
      options: [
        {
          text: 'Все числа различны',
          correct: true,
        },
        {
          text: 'Не все числа различны',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-9',
      kind: 'multi',
      prompt: 'Какие условия равносильны условию `100 <= a < 1000`?',
      options: [
        {
          text: '`100 <= a and a < 1000`',
          correct: true,
        },
        {
          text: '`a >= 100 and a < 1000`',
          correct: true,
        },
        {
          text: '`not (a < 100 or a >= 1000)`',
          correct: true,
        },
        {
          text: '`100 <= a or a < 1000`',
          correct: false,
        },
        {
          text: '`a > 100 and a <= 1000`',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-10',
      kind: 'single',
      prompt:
        'В каком порядке выполняется условие, в котором есть арифметика, сравнения и логические операторы?',
      options: [
        {
          text: 'Арифметика, сравнения, логические операторы',
          correct: true,
        },
        {
          text: 'Логические операторы, сравнения, арифметика',
          correct: false,
        },
        {
          text: 'Сравнения, арифметика, логические операторы',
          correct: false,
        },
        {
          text: 'Строго слева направо',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-11',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 7\nif a >= 2 and a <= 17:\n    b = 3\nelse:\n    b = 5\np = (a + b) * (a + b)\nprint(p)\n```',
      answer: '100',
    },
    {
      id: '4.2-12',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 33\nif not (a > 33):\n    print("a меньше или равно 33")\nelse:\n    print("a больше 33")\n```',
      options: [
        {
          text: 'a меньше или равно 33',
          correct: true,
        },
        {
          text: 'a больше 33',
          correct: false,
        },
        {
          text: 'True',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-13',
      kind: 'multi',
      prompt:
        "В программе определены переменные:\n\n```python\nriver1 = 'Кама'\nriver2 = 'Рейн'\n```\n\nКакие выражения дают `True`?",
      options: [
        {
          text: "`river1 == 'Кама' and river2 != 'Нил'`",
          correct: true,
        },
        {
          text: "`river1 == 'Нева' or river2 == 'Рейн'`",
          correct: true,
        },
        {
          text: "`not river1 == 'Кама'`",
          correct: false,
        },
        {
          text: "`river1 != 'Кама' or river2 != 'Рейн'`",
          correct: false,
        },
        {
          text: "`river1 == 'Кама' and not river2 == 'Рейн'`",
          correct: false,
        },
      ],
    },
  ],
  '5.1': [
    {
      id: '5.1-1',
      kind: 'input',
      prompt:
        "Сколько раз будет напечатан текст `Python` в результате выполнения приведённого ниже кода?\n\n```python\nfor i in range(6):\n    print('Python')\n```",
      answer: '6',
    },
    {
      id: '5.1-2',
      kind: 'single',
      prompt: 'Какие числа выдаёт `range(7)`?',
      options: [
        {
          text: '0, 1, 2, 3, 4, 5, 6',
          correct: true,
        },
        {
          text: '1, 2, 3, 4, 5, 6, 7',
          correct: false,
        },
        {
          text: '0, 1, 2, 3, 4, 5, 6, 7',
          correct: false,
        },
        {
          text: '7',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-3',
      kind: 'single',
      prompt: 'Какие числа выдаёт `range(3, 11, 2)`?',
      options: [
        {
          text: '3, 5, 7, 9, 11',
          correct: false,
        },
        {
          text: '3, 5, 7, 9',
          correct: true,
        },
        {
          text: '3, 4, 5, 6, 7, 8, 9, 10',
          correct: false,
        },
        {
          text: '2, 4, 6, 8, 10',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-4',
      kind: 'single',
      prompt: 'Какие числа выдаёт `range(10, 0, -2)`?',
      options: [
        {
          text: '10, 8, 6, 4, 2',
          correct: true,
        },
        {
          text: '10, 8, 6, 4, 2, 0',
          correct: false,
        },
        {
          text: '0, 2, 4, 6, 8, 10',
          correct: false,
        },
        {
          text: 'Ни одного числа',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-5',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ntotal = 0\nfor i in range(1, 6):\n    total += i\nprint(total)\n```',
      answer: '15',
    },
    {
      id: '5.1-6',
      kind: 'multi',
      prompt: 'С какими `range()` цикл `for` выполнится ровно 5 раз?',
      options: [
        {
          text: '`range(5)`',
          correct: true,
        },
        {
          text: '`range(1, 6)`',
          correct: true,
        },
        {
          text: '`range(0, 10, 2)`',
          correct: true,
        },
        {
          text: '`range(5, 0, -1)`',
          correct: true,
        },
        {
          text: '`range(1, 5)`',
          correct: false,
        },
        {
          text: '`range(0, 5, 2)`',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-7',
      kind: 'single',
      prompt:
        'Сколько раз выполнится тело цикла?\n\n```python\nfor t in range(34, 19):\n    print("Этот текст выведен не будет")\n```',
      options: [
        {
          text: '0',
          correct: true,
        },
        {
          text: '15',
          correct: false,
        },
        {
          text: '19',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-8',
      kind: 'single',
      prompt:
        'Какое число будет выведено последним?\n\n```python\nfor i in range(2, 10):\n    print(i)\n    if i > 5:\n        break\n```',
      options: [
        {
          text: '5',
          correct: false,
        },
        {
          text: '6',
          correct: true,
        },
        {
          text: '9',
          correct: false,
        },
        {
          text: '10',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-9',
      kind: 'single',
      prompt:
        'Какие числа выведет приведённый ниже код (каждое с новой строки)?\n\n```python\nfor i in range(5):\n    if i == 3:\n        continue\n    print(i)\n```',
      options: [
        {
          text: '0, 1, 2',
          correct: false,
        },
        {
          text: '0, 1, 2, 4',
          correct: true,
        },
        {
          text: '0, 1, 2, 3, 4',
          correct: false,
        },
        {
          text: '3',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nword = "абракадабра"\ncount = 0\nfor letter in word:\n    if letter == "р":\n        count += 1\nprint(count)\n```',
      answer: '2',
    },
    {
      id: '5.1-11',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Каждое повторение тела цикла называется итерацией',
          correct: true,
        },
        {
          text: 'Правая граница в `range()` не включается',
          correct: true,
        },
        {
          text: 'Переменная цикла обязательно должна называться `i`',
          correct: false,
        },
        {
          text: '`break` пропускает только текущую итерацию, а цикл продолжается',
          correct: false,
        },
        {
          text: 'Цикл `for` может перебирать символы строки',
          correct: true,
        },
        {
          text: 'Если шаг в `range()` не указан, он равен 1',
          correct: true,
        },
      ],
    },
    {
      id: '5.1-12',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nresult = 0\nfor i in range(10):\n    if i % 2 == 0:\n        continue\n    result += i\nprint(result)\n```',
      answer: '25',
    },
    {
      id: '5.1-13',
      kind: 'single',
      prompt:
        'Чему равна переменная `letter` на третьей итерации цикла?\n\n```python\nfor letter in "Python":\n    print(letter)\n```',
      options: [
        {
          text: 'y',
          correct: false,
        },
        {
          text: 't',
          correct: true,
        },
        {
          text: 'h',
          correct: false,
        },
        {
          text: 'P',
          correct: false,
        },
      ],
    },
  ],
  '5.2': [
    {
      id: '5.2-1',
      kind: 'single',
      prompt: 'Как работает цикл `while`?',
      options: [
        {
          text: 'Повторяет команды заданное в `range()` количество раз',
          correct: false,
        },
        {
          text: 'Повторяет команды, пока условие верно',
          correct: true,
        },
        {
          text: 'Выполняет команды один раз, если условие верно',
          correct: false,
        },
        {
          text: 'Повторяет команды, пока условие ложно',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-2',
      kind: 'single',
      prompt:
        "Сколько раз будет напечатан текст `Python awesome!`?\n\n```python\ncount = 10\nwhile count < 1:\n    print('Python awesome!')\n```",
      options: [
        {
          text: '0',
          correct: true,
        },
        {
          text: '1',
          correct: false,
        },
        {
          text: '10',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-3',
      kind: 'single',
      prompt:
        "Сколько раз будет напечатан текст `Python awesome!`?\n\n```python\ncount = 1\nwhile count < 10:\n    print('Python awesome!')\n    count += 1\n```",
      options: [
        {
          text: '10',
          correct: false,
        },
        {
          text: '9',
          correct: true,
        },
        {
          text: '1',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-4',
      kind: 'single',
      prompt:
        "Сколько раз будет напечатан текст `Python awesome!`?\n\n```python\ncount = 1\nwhile count < 10:\n    print('Python awesome!')\n```",
      options: [
        {
          text: '9',
          correct: false,
        },
        {
          text: '10',
          correct: false,
        },
        {
          text: '0',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: true,
        },
      ],
    },
    {
      id: '5.2-5',
      kind: 'input',
      prompt:
        "Какое число нужно написать вместо многоточия, чтобы цикл выполнился ровно 7 раз?\n\n```python\ni = 5\nwhile i <= ...:\n    print('Python awesome!')\n    i += 1\n```",
      answer: '11',
    },
    {
      id: '5.2-6',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ns = 0\nnum = int(input())\nwhile num != 0:\n    s += num\n    num = int(input())\nprint(s)\n```\n\n```pyin\n5\n3\n-2\n0\n7\n```',
      answer: '6',
    },
    {
      id: '5.2-7',
      kind: 'single',
      prompt: 'Какая запись равносильна `x += 3`?',
      options: [
        {
          text: '`x = 3`',
          correct: false,
        },
        {
          text: '`x = x + 3`',
          correct: true,
        },
        {
          text: '`x == x + 3`',
          correct: false,
        },
        {
          text: '`x = x * 3`',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-8',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Условие `while` проверяется перед каждым повторением',
          correct: true,
        },
        {
          text: 'Цикл `while` может не выполниться ни разу',
          correct: true,
        },
        {
          text: 'Любой цикл `for` можно переписать через `while`',
          correct: true,
        },
        {
          text: 'В `while` переменная из условия меняется сама, как в `for`',
          correct: false,
        },
        {
          text: 'Бесконечную программу в IDLE можно остановить сочетанием `Ctrl + C`',
          correct: true,
        },
      ],
    },
    {
      id: '5.2-9',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ni = 7\na = 5\nwhile i < 11:\n    a += i\n    i += 2\nprint(a)\n```',
      answer: '21',
    },
    {
      id: '5.2-10',
      kind: 'single',
      prompt:
        'Зачем в программе «сумма чисел до нуля» строка `num = int(input())` стоит перед циклом?\n\n```python\ns = 0\nnum = int(input())\nwhile num != 0:\n    s += num\n    num = int(input())\nprint(s)\n```',
      options: [
        {
          text: 'Чтобы цикл выполнился ровно один раз',
          correct: false,
        },
        {
          text: 'Чтобы при первой проверке условия переменная `num` уже существовала',
          correct: true,
        },
        {
          text: 'Чтобы ноль не попал в сумму',
          correct: false,
        },
        {
          text: 'Без неё программа работает так же, это лишняя строка',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-11',
      kind: 'multi',
      prompt: 'Какие из циклов будут выполняться бесконечно?',
      options: [
        {
          text: 'Вариант А\n\n```python\ni = 0\nwhile i < 10:\n    print(i)\n```',
          correct: true,
        },
        {
          text: "Вариант Б\n\n```python\nwhile 2 * 2 == 4:\n    print('🐝')\n```",
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ni = 10\nwhile i > 0:\n    i += 1\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ni = 0\nwhile i < 10:\n    i += 1\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\na = 10\nwhile a > 20:\n    print(a)\n```',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-12',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nnum = 4\nwhile num < 10:\n    num += 2\nprint(num)\n```',
      options: [
        {
          text: '8',
          correct: false,
        },
        {
          text: '10',
          correct: true,
        },
        {
          text: '12',
          correct: false,
        },
        {
          text: '4',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-13',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nn = 100\ncount = 0\nwhile n > 1:\n    n //= 2\n    count += 1\nprint(count)\n```',
      answer: '6',
    },
    {
      id: '5.2-14',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ni = 100\nwhile i > 0:\n    if i == 40:\n        break\n    i -= 20\nprint(i)\n```',
      options: [
        {
          text: '0',
          correct: false,
        },
        {
          text: '40',
          correct: true,
        },
        {
          text: '20',
          correct: false,
        },
        {
          text: '60',
          correct: false,
        },
      ],
    },
  ],
  '5.3': [
    {
      id: '5.3-1',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nfor i in range(3):\n    for j in range(4):\n        print("i =", i, "j =", j)\n```',
      answer: '12',
    },
    {
      id: '5.3-2',
      kind: 'single',
      prompt:
        'Какая строка будет выведена пятой?\n\n```python\nfor i in range(3):\n    for j in range(4):\n        print("i =", i, "j =", j)\n```',
      options: [
        {
          text: 'i = 0 j = 4',
          correct: false,
        },
        {
          text: 'i = 1 j = 0',
          correct: true,
        },
        {
          text: 'i = 1 j = 1',
          correct: false,
        },
        {
          text: 'i = 2 j = 0',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-3',
      kind: 'single',
      prompt: 'Какая переменная меняется быстрее во вложенных циклах?',
      options: [
        {
          text: 'Переменная внешнего цикла',
          correct: false,
        },
        {
          text: 'Переменная самого внутреннего цикла',
          correct: true,
        },
        {
          text: 'Обе меняются одинаково',
          correct: false,
        },
        {
          text: 'Зависит от названий переменных',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-4',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ntotal = 0\nfor i in range(1, 4):\n    for j in range(3, 5):\n        total += i + j\nprint(total)\n```',
      answer: '33',
    },
    {
      id: '5.3-5',
      kind: 'single',
      prompt: 'Что делает `break`, написанный во внутреннем из двух вложенных циклов?',
      options: [
        {
          text: 'Прерывает оба цикла',
          correct: false,
        },
        {
          text: 'Прерывает только внутренний цикл, внешний продолжает работу',
          correct: true,
        },
        {
          text: 'Прерывает только внешний цикл',
          correct: false,
        },
        {
          text: 'Пропускает одну итерацию внешнего цикла',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-6',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Полный проход внутреннего цикла это одна итерация внешнего',
          correct: true,
        },
        {
          text: 'У вложенных циклов должны быть разные переменные',
          correct: true,
        },
        {
          text: '`continue` во внутреннем цикле переходит к следующей итерации внешнего цикла',
          correct: false,
        },
        {
          text: '`break` во внутреннем цикле останавливает и внешний цикл',
          correct: false,
        },
        {
          text: 'Внутри цикла `for` можно написать цикл `while`',
          correct: true,
        },
      ],
    },
    {
      id: '5.3-7',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nfor i in range(10):\n    for j in range(10):\n        for k in range(10):\n            for m in range(10):\n                print(i, j, k, m)\n```',
      answer: '10000',
    },
    {
      id: '5.3-8',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ncounter = 0\nfor i in range(99, 102):\n    temp = i\n    while temp > 0:\n        counter += 1\n        temp //= 10\nprint(counter)\n```',
      answer: '8',
    },
    {
      id: '5.3-9',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ncount = 0\nfor i in range(4):\n    for j in range(20):\n        count += 1\n        if j > 2:\n            break\nprint(count)\n```',
      options: [
        {
          text: '80',
          correct: false,
        },
        {
          text: '16',
          correct: true,
        },
        {
          text: '12',
          correct: false,
        },
        {
          text: '4',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-10',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ncount = 0\nfor i in range(3):\n    for j in range(5):\n        if j == 2:\n            continue\n        count += 1\nprint(count)\n```',
      options: [
        {
          text: '15',
          correct: false,
        },
        {
          text: '12',
          correct: true,
        },
        {
          text: '6',
          correct: false,
        },
        {
          text: '3',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-11',
      kind: 'multi',
      prompt:
        'Какие строки выведет приведённый ниже код?\n\n```python\nfor i in range(1, 3):\n    for j in range(i, 3):\n        print(i, j)\n```',
      options: [
        {
          text: '1 1',
          correct: true,
        },
        {
          text: '1 2',
          correct: true,
        },
        {
          text: '2 2',
          correct: true,
        },
        {
          text: '2 1',
          correct: false,
        },
        {
          text: '2 3',
          correct: false,
        },
        {
          text: '1 3',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-12',
      kind: 'single',
      prompt:
        'Какая строка будет выведена последней?\n\n```python\nfor i in range(2):\n    for j in range(3):\n        print(i, j)\n```',
      options: [
        {
          text: '2 3',
          correct: false,
        },
        {
          text: '1 2',
          correct: true,
        },
        {
          text: '1 3',
          correct: false,
        },
        {
          text: '2 2',
          correct: false,
        },
      ],
    },
  ],
  '6.1': [
    {
      id: '6.1-1',
      kind: 'single',
      prompt: 'Что в Python называют коллекцией?',
      options: [
        {
          text: 'Тип данных, который может хранить сразу несколько значений',
          correct: true,
        },
        {
          text: 'Любую переменную, которой присвоено значение',
          correct: false,
        },
        {
          text: 'Только строку, потому что она состоит из символов',
          correct: false,
        },
        {
          text: 'Набор встроенных функций для работы с числами',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-2',
      kind: 'single',
      prompt:
        'Что произойдёт, если обратиться по индексу к символу, которого в строке нет (например, `s[0]` для пустой строки)?',
      options: [
        {
          text: 'Вернётся пустая строка `""`',
          correct: false,
        },
        {
          text: 'Вернётся `None`',
          correct: false,
        },
        {
          text: 'Возникнет ошибка `IndexError`',
          correct: true,
        },
        {
          text: 'Программа выведет последний существующий символ',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-3',
      kind: 'single',
      prompt: 'В срезе `строка[начало:конец:шаг]` как берутся границы?',
      options: [
        {
          text: 'начало включается, конец не включается',
          correct: true,
        },
        {
          text: 'начало не включается, конец включается',
          correct: false,
        },
        {
          text: 'включаются обе границы',
          correct: false,
        },
        {
          text: 'не включаются ни начало, ни конец',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-4',
      kind: 'single',
      prompt: 'Что вернёт срез, если указанные границы выходят за пределы строки?',
      options: [
        {
          text: 'Ошибку `IndexError`',
          correct: false,
        },
        {
          text: 'Пустую строку `""`',
          correct: false,
        },
        {
          text: '`None`',
          correct: false,
        },
        {
          text: 'Ту часть строки, которая существует, без ошибки',
          correct: true,
        },
      ],
    },
    {
      id: '6.1-5',
      kind: 'single',
      prompt: 'Что будет при выполнении `word = "мир"`, а затем `word[0] = "п"`?',
      options: [
        {
          text: 'Строка станет `"пир"`',
          correct: false,
        },
        {
          text: 'Возникнет ошибка `TypeError`: строку нельзя менять на месте',
          correct: true,
        },
        {
          text: 'Создастся новая строка `"пир"`, а старая удалится',
          correct: false,
        },
        {
          text: 'Ничего, присваивание просто проигнорируется',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-6',
      kind: 'single',
      prompt: 'Что делает строковый метод (например, `replace` или `upper`) с исходной строкой?',
      options: [
        {
          text: 'Меняет исходную строку на месте',
          correct: false,
        },
        {
          text: 'Удаляет исходную строку из памяти',
          correct: false,
        },
        {
          text: 'Не меняет исходную строку, а возвращает новую',
          correct: true,
        },
        {
          text: 'Меняет строку, только если результат сохранить в ту же переменную',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-7',
      kind: 'single',
      prompt: 'Чем отличается `find` от `index`, если подстрока в строке не найдена?',
      options: [
        {
          text: '`find` вызывает `ValueError`, `index` возвращает -1',
          correct: false,
        },
        {
          text: '`find` возвращает -1, `index` вызывает исключение `ValueError`',
          correct: true,
        },
        {
          text: 'оба возвращают -1',
          correct: false,
        },
        {
          text: 'оба вызывают ошибку `IndexError`',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-8',
      kind: 'input',
      prompt: 'Что выведет программа? Впишите вывод.\n\n```python\ns = "Python"\nprint(s[-2])\n```',
      answer: 'o',
    },
    {
      id: '6.1-9',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ns = "0123456789"\nprint(s[::3])\n```',
      answer: '0369',
    },
    {
      id: '6.1-10',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\ns = "hello"\nprint(s[::-1])\n```',
      options: [
        {
          text: '`hello`',
          correct: false,
        },
        {
          text: '`olleh`',
          correct: true,
        },
        {
          text: '`hlo`',
          correct: false,
        },
        {
          text: '`olle`',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-11',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ns = "abc"\nr = ""\nfor c in s:\n    r = c + r\nprint(r)\n```',
      options: [
        {
          text: '`abc`',
          correct: false,
        },
        {
          text: '`abcabc`',
          correct: false,
        },
        {
          text: 'пустая строка',
          correct: false,
        },
        {
          text: '`cba`',
          correct: true,
        },
      ],
    },
    {
      id: '6.1-12',
      kind: 'multi',
      prompt: 'Какие выражения вернут `True`? Выберите все верные ответы.',
      options: [
        {
          text: '`"ab" in "cab"`',
          correct: true,
        },
        {
          text: '`"ba" in "cab"`',
          correct: false,
        },
        {
          text: '`"x" not in "cab"`',
          correct: true,
        },
        {
          text: '`"c" in "cab"`',
          correct: true,
        },
      ],
    },
  ],
  '6.2': [
    {
      id: '6.2-1',
      kind: 'single',
      prompt: 'Чем список (`list`) отличается от строки?',
      options: [
        {
          text: 'Список изменяемый: элементы можно заменять, добавлять и удалять',
          correct: true,
        },
        {
          text: 'Список может хранить только числа',
          correct: false,
        },
        {
          text: 'В списке нельзя обращаться к элементам по индексу',
          correct: false,
        },
        {
          text: 'Список, в отличие от строки, нельзя перебрать циклом',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-2',
      kind: 'single',
      prompt: 'Каким методом добавляют элемент в конец списка?',
      options: [
        {
          text: '`add()`',
          correct: false,
        },
        {
          text: '`append()`',
          correct: true,
        },
        {
          text: '`insert()`',
          correct: false,
        },
        {
          text: '`push()`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-3',
      kind: 'single',
      prompt: 'Что делает `del numbers[-1]`?',
      options: [
        {
          text: 'Удаляет последний элемент списка',
          correct: true,
        },
        {
          text: 'Присваивает последнему элементу значение `None`',
          correct: false,
        },
        {
          text: 'Удаляет весь список целиком',
          correct: false,
        },
        {
          text: 'Возвращает последний элемент, не удаляя его',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-4',
      kind: 'single',
      prompt: 'Что делает списочное выражение `[выражение for элемент in коллекция]`?',
      options: [
        {
          text: 'Проверяет, есть ли выражение среди элементов коллекции',
          correct: false,
        },
        {
          text: 'Для каждого элемента коллекции вычисляет выражение и собирает из результатов новый список',
          correct: true,
        },
        {
          text: 'Меняет исходную коллекцию на месте',
          correct: false,
        },
        {
          text: 'Сортирует коллекцию по значению выражения',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-5',
      kind: 'multi',
      prompt: 'Какие значения `all()` и `any()` считают ложными? Выберите все верные ответы.',
      options: [
        {
          text: '`0`',
          correct: true,
        },
        {
          text: 'пустая строка `""`',
          correct: true,
        },
        {
          text: 'пустой список `[]`',
          correct: true,
        },
        {
          text: '`None`',
          correct: true,
        },
        {
          text: 'список `[0]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-6',
      kind: 'single',
      prompt: 'Чем отличаются `sorted(s)` и `s.sort()`?',
      options: [
        {
          text: '`sorted(s)` сортирует по убыванию, `s.sort()` по возрастанию',
          correct: false,
        },
        {
          text: '`sorted(s)` возвращает новый список, не меняя исходный, а `s.sort()` меняет исходный список на месте',
          correct: true,
        },
        {
          text: '`sorted(s)` меняет список на месте, а `s.sort()` возвращает новый',
          correct: false,
        },
        {
          text: 'они полностью одинаковы',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = [10, 20, 30, 40, 50]\nprint(numbers[1:3])\n```',
      options: [
        {
          text: '`[10, 20, 30]`',
          correct: false,
        },
        {
          text: '`[20, 30]`',
          correct: true,
        },
        {
          text: '`[20, 30, 40]`',
          correct: false,
        },
        {
          text: '`[10, 20]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = [1, 2, 3, 4, 5]\ndel numbers[::2]\nprint(numbers)\n```',
      options: [
        {
          text: '`[2, 4]`',
          correct: true,
        },
        {
          text: '`[1, 3, 5]`',
          correct: false,
        },
        {
          text: '`[1, 2, 3, 4, 5]`',
          correct: false,
        },
        {
          text: '`[]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nevens = [x for x in range(10) if x % 2 == 0]\nprint(evens)\n```',
      options: [
        {
          text: '`[1, 3, 5, 7, 9]`',
          correct: false,
        },
        {
          text: '`[0, 2, 4, 6, 8]`',
          correct: true,
        },
        {
          text: '`[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]`',
          correct: false,
        },
        {
          text: '`[2, 4, 6, 8, 10]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ns = [1, 2, 3]\nx = s.pop()\nprint(x)\n```',
      answer: '3',
    },
    {
      id: '6.2-11',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ns = [1, 2, 3, 2, 1]\ns.remove(2)\nprint(s)\n```',
      options: [
        {
          text: '`[1, 3, 1]`',
          correct: false,
        },
        {
          text: '`[1, 3, 2, 1]`',
          correct: true,
        },
        {
          text: '`[1, 2, 3, 1]`',
          correct: false,
        },
        {
          text: '`[3, 2, 1]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nprint([1, 1, 1, 2, 3, 1].count(1))\n```',
      answer: '4',
    },
  ],
  '6.3': [
    {
      id: '6.3-1',
      kind: 'single',
      prompt: 'Что такое кортеж (`tuple`)?',
      options: [
        {
          text: 'Упорядоченная коллекция, как список, но неизменяемая',
          correct: true,
        },
        {
          text: 'Неупорядоченная коллекция уникальных значений',
          correct: false,
        },
        {
          text: 'Изменяемая коллекция, как список, но только из чисел',
          correct: false,
        },
        {
          text: 'Другое название строки',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-2',
      kind: 'single',
      prompt: 'Что нельзя сделать с кортежем после его создания?',
      options: [
        {
          text: 'Обратиться к элементу по индексу',
          correct: false,
        },
        {
          text: 'Изменить, удалить или добавить элементы',
          correct: true,
        },
        {
          text: 'Взять срез',
          correct: false,
        },
        {
          text: 'Проверить вхождение элемента через `in`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-3',
      kind: 'single',
      prompt: 'Как правильно создать кортеж из одного элемента `5`?',
      options: [
        {
          text: '`(5)`',
          correct: false,
        },
        {
          text: '`(5,)`',
          correct: true,
        },
        {
          text: '`[5]`',
          correct: false,
        },
        {
          text: '`{5}`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-4',
      kind: 'single',
      prompt: 'Чем будет значение `(5)` без запятой?',
      options: [
        {
          text: 'Кортежем из одного элемента',
          correct: false,
        },
        {
          text: 'Обычным значением в скобках (здесь числом `5`), а не кортежем',
          correct: true,
        },
        {
          text: 'Пустым кортежем',
          correct: false,
        },
        {
          text: 'Списком `[5]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-5',
      kind: 'multi',
      prompt: 'Какие операции и методы доступны кортежу? Выберите все верные ответы.',
      options: [
        {
          text: 'Доступ по индексу и срезы',
          correct: true,
        },
        {
          text: 'Проверка вхождения через `in`',
          correct: true,
        },
        {
          text: '`len()`, `min()`, `max()`, `count()`, `index()`',
          correct: true,
        },
        {
          text: '`append()` для добавления элемента',
          correct: false,
        },
        {
          text: '`sort()` для сортировки на месте',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-6',
      kind: 'single',
      prompt: 'Чем удобен кортеж по сравнению со списком?',
      options: [
        {
          text: 'Он быстрее сортируется',
          correct: false,
        },
        {
          text: 'Он позволяет хранить больше элементов',
          correct: false,
        },
        {
          text: 'Он защищает данные от случайных изменений, так как неизменяем',
          correct: true,
        },
        {
          text: 'В нём можно хранить только уникальные значения',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-7',
      kind: 'input',
      prompt: 'Что выведет программа? Впишите вывод.\n\n```python\nprint(len((1, 2, 3)))\n```',
      answer: '3',
    },
    {
      id: '6.3-8',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nt = (10, 20, 30)\nprint(t[1])\n```',
      options: [
        {
          text: '`10`',
          correct: false,
        },
        {
          text: '`20`',
          correct: true,
        },
        {
          text: '`30`',
          correct: false,
        },
        {
          text: '`(20,)`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-9',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nt = (1, 2, 3, 4, 5)\nprint(t[1:3])\n```',
      options: [
        {
          text: '`(2, 3)`',
          correct: true,
        },
        {
          text: '`[2, 3]`',
          correct: false,
        },
        {
          text: '`(2, 3, 4)`',
          correct: false,
        },
        {
          text: '`(1, 2)`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-10',
      kind: 'input',
      prompt: 'Что выведет программа? Впишите вывод.\n\n```python\na = (5)\nprint(a + 1)\n```',
      answer: '6',
    },
    {
      id: '6.3-11',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nt = (1, 2, 3)\nt[0] = 9\nprint(t)\n```',
      options: [
        {
          text: '`(9, 2, 3)`',
          correct: false,
        },
        {
          text: '`[9, 2, 3]`',
          correct: false,
        },
        {
          text: 'Ошибка `TypeError`',
          correct: true,
        },
        {
          text: '`(1, 2, 3)`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nprint((1, 2, 2, 3, 2).count(2))\n```',
      answer: '3',
    },
  ],
  '6.4': [
    {
      id: '6.4-1',
      kind: 'single',
      prompt: 'Что произойдёт с повторяющимися значениями при добавлении их во множество?',
      options: [
        {
          text: 'Повторы сохранятся, как в списке',
          correct: false,
        },
        {
          text: 'Дубликаты удаляются, остаются только уникальные значения',
          correct: true,
        },
        {
          text: 'Возникнет ошибка `ValueError`',
          correct: false,
        },
        {
          text: 'Множество оставит только первый и последний повтор',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-2',
      kind: 'single',
      prompt: 'Что верно про порядок элементов во множестве?',
      options: [
        {
          text: 'Элементы хранятся в порядке добавления',
          correct: false,
        },
        {
          text: 'Элементы всегда отсортированы по возрастанию',
          correct: false,
        },
        {
          text: 'Порядок не фиксирован, у элементов нет индексов',
          correct: true,
        },
        {
          text: 'Порядок можно задать вручную через индексы',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-3',
      kind: 'single',
      prompt: 'Как создать пустое множество?',
      options: [
        {
          text: '`{}`',
          correct: false,
        },
        {
          text: '`set()`',
          correct: true,
        },
        {
          text: '`[]`',
          correct: false,
        },
        {
          text: '`()`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-4',
      kind: 'single',
      prompt: 'Какая операция возвращает только общие элементы двух множеств (пересечение)?',
      options: [
        {
          text: '`|`',
          correct: false,
        },
        {
          text: '`&`',
          correct: true,
        },
        {
          text: '`-`',
          correct: false,
        },
        {
          text: '`^`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-5',
      kind: 'multi',
      prompt: 'Какие утверждения о множестве верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Хранит только уникальные значения',
          correct: true,
        },
        {
          text: 'Не сохраняет порядок элементов',
          correct: true,
        },
        {
          text: 'Изменяемое: есть методы `add`, `remove`',
          correct: true,
        },
        {
          text: 'Поддерживает обращение к элементам по индексу',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-6',
      kind: 'single',
      prompt: 'Что произойдёт при вызове `s.remove(e)`, если элемента `e` во множестве нет?',
      options: [
        {
          text: 'Ничего, множество не изменится',
          correct: false,
        },
        {
          text: 'Возникнет исключение `KeyError`',
          correct: true,
        },
        {
          text: 'Элемент добавится во множество',
          correct: false,
        },
        {
          text: 'Вернётся `False`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-7',
      kind: 'input',
      prompt: 'Что выведет программа? Впишите вывод.\n\n```python\nprint(len(set("колокол")))\n```',
      answer: '3',
    },
    {
      id: '6.4-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ns_1 = {1, 2, 3}\ns_2 = {3, 4, 5}\nprint(sorted(s_1 & s_2))\n```',
      options: [
        {
          text: '`[1, 2, 3, 4, 5]`',
          correct: false,
        },
        {
          text: '`[3]`',
          correct: true,
        },
        {
          text: '`[1, 2]`',
          correct: false,
        },
        {
          text: '`[1, 2, 4, 5]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ns_1 = {1, 2, 3}\ns_2 = {3, 4, 5}\nprint(sorted(s_1 | s_2))\n```',
      options: [
        {
          text: '`[1, 2, 3, 4, 5]`',
          correct: true,
        },
        {
          text: '`[3]`',
          correct: false,
        },
        {
          text: '`[1, 2, 3, 3, 4, 5]`',
          correct: false,
        },
        {
          text: '`[1, 2]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-10',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ns_1 = {1, 2, 3}\ns_2 = {3, 4, 5}\nprint(sorted(s_1 - s_2))\n```',
      options: [
        {
          text: '`[3]`',
          correct: false,
        },
        {
          text: '`[4, 5]`',
          correct: false,
        },
        {
          text: '`[1, 2]`',
          correct: true,
        },
        {
          text: '`[1, 2, 4, 5]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-11',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nprint(sorted({1, 2, 3} ^ {3, 4, 5}))\n```',
      options: [
        {
          text: '`[3]`',
          correct: false,
        },
        {
          text: '`[1, 2, 4, 5]`',
          correct: true,
        },
        {
          text: '`[1, 2, 3, 4, 5]`',
          correct: false,
        },
        {
          text: '`[1, 2]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-12',
      kind: 'input',
      prompt: 'Что выведет программа? Впишите вывод.\n\n```python\nprint({1, 2} <= {1, 2, 3})\n```',
      answer: 'True',
    },
  ],
  '6.5': [
    {
      id: '6.5-1',
      kind: 'single',
      prompt: 'Что может быть ключом словаря?',
      options: [
        {
          text: 'Только строки',
          correct: false,
        },
        {
          text: 'Только числа',
          correct: false,
        },
        {
          text: 'Неизменяемые типы: строки, числа, кортежи',
          correct: true,
        },
        {
          text: 'Любые значения, включая списки',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-2',
      kind: 'single',
      prompt: 'Что произойдёт при обращении `d[key]` к несуществующему ключу?',
      options: [
        {
          text: 'Вернётся `None`',
          correct: false,
        },
        {
          text: 'Вернётся пустая строка',
          correct: false,
        },
        {
          text: 'Ключ создастся автоматически со значением `None`',
          correct: false,
        },
        {
          text: 'Возникнет ошибка `KeyError`',
          correct: true,
        },
      ],
    },
    {
      id: '6.5-3',
      kind: 'single',
      prompt:
        'Как получить значение по ключу так, чтобы при его отсутствии не было ошибки, а вернулось запасное значение?',
      options: [
        {
          text: '`d.get(key, default)`',
          correct: true,
        },
        {
          text: '`d[key]`',
          correct: false,
        },
        {
          text: '`d.pop(key)` без второго аргумента',
          correct: false,
        },
        {
          text: '`del d[key]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-4',
      kind: 'single',
      prompt:
        'Что произойдёт при записи значения по уже существующему ключу, например `d["key"] = "new"`?',
      options: [
        {
          text: 'Возникнет ошибка, ключ уже занят',
          correct: false,
        },
        {
          text: 'Старое значение заменится новым',
          correct: true,
        },
        {
          text: 'Создастся второй ключ с тем же именем',
          correct: false,
        },
        {
          text: 'Значение добавится к старому через запятую',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-5',
      kind: 'single',
      prompt:
        'Что принимает переменная цикла на каждой итерации в `for x in d` (где `d` это словарь)?',
      options: [
        {
          text: 'Пару (ключ, значение)',
          correct: false,
        },
        {
          text: 'Значение',
          correct: false,
        },
        {
          text: 'Ключ',
          correct: true,
        },
        {
          text: 'Индекс',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-6',
      kind: 'single',
      prompt: 'Что возвращает метод `d.items()`?',
      options: [
        {
          text: 'Итерируемый объект из кортежей (ключ, значение)',
          correct: true,
        },
        {
          text: 'Список только ключей',
          correct: false,
        },
        {
          text: 'Список только значений',
          correct: false,
        },
        {
          text: 'Число пар в словаре',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-7',
      kind: 'multi',
      prompt: 'Какие утверждения о словаре верны? Выберите все верные ответы.',
      options: [
        {
          text: '`len(d)` возвращает количество ключей',
          correct: true,
        },
        {
          text: 'Значением может быть коллекция, например список',
          correct: true,
        },
        {
          text: '`keys()` возвращает ключи, `values()` значения',
          correct: true,
        },
        {
          text: 'Ключом может быть список',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-8',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nd = {"a": 1}\nd["b"] = 2\nprint(d)\n```',
      options: [
        {
          text: "`{'a': 1}`",
          correct: false,
        },
        {
          text: "`{'b': 2}`",
          correct: false,
        },
        {
          text: "`{'a': 1, 'b': 2}`",
          correct: true,
        },
        {
          text: "`{'a': 1, 'b': 1}`",
          correct: false,
        },
      ],
    },
    {
      id: '6.5-9',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nd = {"a": 1, "b": 2}\nx = d.pop("a")\nprint(x)\n```',
      answer: '1',
    },
    {
      id: '6.5-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nprint("b" in {"a": 1, "b": 2})\n```',
      answer: 'True',
    },
    {
      id: '6.5-11',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ncities = {"Россия": ["Москва", "Казань"]}\nprint(cities["Россия"][1])\n```',
      options: [
        {
          text: '`Москва`',
          correct: false,
        },
        {
          text: '`Казань`',
          correct: true,
        },
        {
          text: "`['Москва', 'Казань']`",
          correct: false,
        },
        {
          text: 'Ошибка',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-12',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ncities = {}\ncities["Россия"] = cities.get("Россия", []) + ["Москва"]\ncities["Россия"] = cities.get("Россия", []) + ["Казань"]\nprint(cities)\n```',
      options: [
        {
          text: "`{'Россия': ['Казань']}`",
          correct: false,
        },
        {
          text: "`{'Россия': ['Москва']}`",
          correct: false,
        },
        {
          text: "`{'Россия': ['Москва', 'Казань']}`",
          correct: true,
        },
        {
          text: '`KeyError`',
          correct: false,
        },
      ],
    },
  ],
  '7.1': [
    {
      id: '7.1-1',
      kind: 'single',
      prompt: 'Что такое аргументы функции?',
      options: [
        {
          text: 'Значения, которые передаются при вызове функции и становятся переменными внутри её тела',
          correct: true,
        },
        {
          text: 'Значения, которые функция передаёт обратно в программу через `return`',
          correct: false,
        },
        {
          text: 'Переменные, которые функция создаёт внутри тела и которые видны после вызова',
          correct: false,
        },
        {
          text: 'Переменные основной программы, которые функция может читать без передачи',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-2',
      kind: 'multi',
      prompt: 'Какие утверждения о `return` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Код после сработавшего `return` выполняется, но его результат отбрасывается',
          correct: false,
        },
        {
          text: 'Как только срабатывает `return`, функция сразу завершается',
          correct: true,
        },
        {
          text: 'В одной функции может быть несколько `return`',
          correct: true,
        },
        {
          text: 'Если в функции нет `return`, она возвращает `None`',
          correct: true,
        },
        {
          text: 'Несколько значений через запятую после `return` приходят в программу списком',
          correct: false,
        },
        {
          text: '`return` выводит значение на экран, поэтому `print` для результата не нужен',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-3',
      kind: 'single',
      prompt: 'Что такое локальная переменная функции?',
      options: [
        {
          text: 'Переменная, которую функция может читать, но не может изменять',
          correct: false,
        },
        {
          text: 'Переменная, которая создана в основной программе перед вызовом функции',
          correct: false,
        },
        {
          text: 'Переменная, которая создаётся при первом вызове функции и затем доступна всей программе',
          correct: false,
        },
        {
          text: 'Переменная, которая доступна только внутри функции и существует лишь во время её выполнения',
          correct: true,
        },
      ],
    },
    {
      id: '7.1-4',
      kind: 'single',
      prompt:
        'Почему `list_arg += [4]` меняет список, переданный в функцию, а `list_arg = [1, 2, 3, 4]` нет?',
      options: [
        {
          text: '`+=` автоматически делает переменную глобальной, как `global`',
          correct: false,
        },
        {
          text: '`=` изменяет внешний список только при возврате его через `return`',
          correct: false,
        },
        {
          text: '`+=` изменяет сам объект на месте, а `=` создаёт новый локальный список, не связанный с внешним',
          correct: true,
        },
        {
          text: '`+=` работает с глобальными переменными, а `=` только с локальными',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-5',
      kind: 'single',
      prompt: 'Для чего нужно ключевое слово `global`?',
      options: [
        {
          text: 'Чтобы значение переменной сохранялось между вызовами функции, оставаясь невидимым снаружи',
          correct: false,
        },
        {
          text: 'Чтобы функция могла прочитать глобальную переменную: без `global` она её не видит',
          correct: false,
        },
        {
          text: 'Чтобы изменить глобальную переменную внутри функции',
          correct: true,
        },
        {
          text: 'Чтобы передать переменную в функцию как аргумент по умолчанию',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-6',
      kind: 'input',
      prompt:
        'Какое значение вернёт функция, в которой нет `return`? Впишите его так, как оно пишется в Python.',
      answer: 'None',
    },
    {
      id: '7.1-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef double(x):\n    print(x * 2)\n\ny = double(5)\nprint(y)\n```',
      options: [
        {
          text: '`None`',
          correct: false,
        },
        {
          text: '`10`',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n10\n10\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\n10\nNone\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.1-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef greet():\n    return "Hi, " + name\n\nname = "Ann"\nprint(greet())\nname = "Bob"\nprint(greet())\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\nHi, Ann\nHi, Bob\n```',
          correct: true,
        },
        {
          text: 'Ошибка `NameError`',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\nHi, Ann\nHi, Ann\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\nHi, Bob\nHi, Bob\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-9',
      kind: 'multi',
      prompt: 'Какие из программ выведут `[1, 2]`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef f(lst):\n    return lst + [2]\n\ndata = [1]\nf(data)\nprint(data)\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef f(lst):\n    lst += [2]\n\ndata = [1]\nf(data)\nprint(data)\n```',
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ndef f():\n    data.append(2)\n\ndata = [1]\nf()\nprint(data)\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef f(lst):\n    return lst + [2]\n\ndata = [1]\ndata = f(data)\nprint(data)\n```',
          correct: true,
        },
        {
          text: 'Вариант Д\n\n```python\ndef f():\n    data = [1, 2]\n\ndata = [1]\nf()\nprint(data)\n```',
          correct: false,
        },
        {
          text: 'Вариант Е\n\n```python\ndef f(lst):\n    lst = lst + [2]\n\ndata = [1]\nf(data)\nprint(data)\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef has_odd(nums):\n    for x in nums:\n        if x % 2 != 0:\n            return True\n        else:\n            return False\n\nprint(has_odd([2, 3, 5]))\n```',
      answer: 'False',
    },
    {
      id: '7.1-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef f(count):\n    count += 1\n    return count\n\nc = 0\nf(c)\nc = f(c)\nf(c)\nprint(c)\n```',
      answer: '1',
    },
    {
      id: '7.1-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef inc():\n    global x\n    x += 1\n    return x\n\nx = 10\ny = inc() + inc()\nprint(x, y)\n```',
      answer: '12 23',
    },
  ],
  '7.2': [
    {
      id: '7.2-1',
      kind: 'single',
      prompt: 'Что такое позиционная передача аргументов?',
      options: [
        {
          text: 'Значения распределяются по параметрам в зависимости от их типа',
          correct: false,
        },
        {
          text: 'Значения передаются с указанием имени параметра, порядок при этом не важен',
          correct: false,
        },
        {
          text: 'Значения передаются в параметры в порядке, обратном записи в определении функции',
          correct: false,
        },
        {
          text: 'Значения перечисляются при вызове и попадают в параметры строго в том порядке, в котором параметры заданы в определении',
          correct: true,
        },
      ],
    },
    {
      id: '7.2-2',
      kind: 'single',
      prompt: 'Когда Python присваивает аргументу значение по умолчанию?',
      options: [
        {
          text: 'При первом вызове, в котором этот аргумент не передан',
          correct: false,
        },
        {
          text: 'Один раз, в момент объявления функции',
          correct: true,
        },
        {
          text: 'Каждый раз, когда в функции выполняется `return`',
          correct: false,
        },
        {
          text: 'При каждом вызове, в котором этот аргумент не передан',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-3',
      kind: 'single',
      prompt: 'Чем опасен список в роли значения по умолчанию (`list_arg=[]`)?',
      options: [
        {
          text: 'Его нельзя изменять внутри функции, можно только читать',
          correct: false,
        },
        {
          text: 'Он сохраняется между вызовами, и изменения из прошлых вызовов попадают в следующие',
          correct: true,
        },
        {
          text: 'Python не разрешает списки как значения по умолчанию и выдаёт ошибку',
          correct: false,
        },
        {
          text: 'Он создаётся заново при каждом вызове, поэтому добавленные элементы теряются',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-4',
      kind: 'single',
      prompt: 'Что дают именованные аргументы?',
      options: [
        {
          text: 'Значение по умолчанию заменяется навсегда, для всех следующих вызовов',
          correct: false,
        },
        {
          text: 'Можно не соблюдать порядок параметров из определения, а вызов становится понятнее',
          correct: true,
        },
        {
          text: 'Аргумент становится обязательным, и его нельзя пропустить',
          correct: false,
        },
        {
          text: 'Можно передать аргумент, которого нет в определении функции',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-5',
      kind: 'multi',
      prompt:
        'Есть функция `def final_price(price, discount=1)`. Какие вызовы записаны правильно? Выберите все верные ответы.',
      options: [
        {
          text: '`final_price(price=1000, 5)`',
          correct: false,
        },
        {
          text: '`final_price(1000, 5)`',
          correct: true,
        },
        {
          text: '`final_price(discount=5, 1000)`',
          correct: false,
        },
        {
          text: '`final_price(1000)`',
          correct: true,
        },
        {
          text: '`final_price(discount=5, price=1000)`',
          correct: true,
        },
        {
          text: '`final_price(1000, discount=5)`',
          correct: true,
        },
      ],
    },
    {
      id: '7.2-6',
      kind: 'input',
      prompt:
        'Что принято указывать значением по умолчанию вместо пустого списка `[]`, чтобы список не сохранялся между вызовами? Впишите значение.',
      answer: 'None',
    },
    {
      id: '7.2-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef add_value(x, list_arg=[]):\n    list_arg += [x]\n    return list_arg\n\nprint(add_value(5))\nprint(add_value(7, [1]))\nprint(add_value(9))\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\n[5]\n[1, 7]\n[9]\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\n[5]\n[5, 1, 7]\n[5, 1, 7, 9]\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n[5]\n[1, 7]\n[5, 9]\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```pyout\n[5]\n[1, 7]\n[5, 7, 9]\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-8',
      kind: 'multi',
      prompt: 'Какие из программ выведут `[1]`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef add(x, lst=[]):\n    lst += [x]\n    return lst\n\nprint(add(1, [5]))\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef add(x, lst=[]):\n    lst = lst + [x]\n    return lst\n\nadd(5)\nprint(add(1))\n```',
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ndef add(x, lst=[]):\n    lst += [x]\n    return lst\n\nadd(5, [])\nprint(add(1))\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef add(x, lst=[]):\n    lst += [x]\n    return lst\n\nadd(5)\nprint(add(1))\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\ndef add(x, lst=None):\n    if lst is None:\n        lst = []\n    lst += [x]\n    return lst\n\nadd(5)\nprint(add(1))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.2-9',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef power(x, n=2):\n    return x ** n\n\nprint(power(3), power(2, 3), power(n=1, x=5))\n```',
      answer: '9 8 5',
    },
    {
      id: '7.2-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef info(name, age=18, city="Москва"):\n    return name + " " + str(age) + " " + city\n\nprint(info("Оля", "Казань"))\n```',
      answer: 'Оля Казань Москва',
    },
    {
      id: '7.2-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nrate = 5\n\ndef final_price(price, discount=rate):\n    return price - price * discount / 100\n\nrate = 10\nprint(final_price(100))\n```',
      answer: '95.0',
    },
    {
      id: '7.2-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef add_value(x, list_arg=None):\n    if list_arg is None:\n        list_arg = []\n    list_arg += [x]\n    return list_arg\n\nnums = [0]\nadd_value(1, nums)\nadd_value(2)\nprint(add_value(3, nums))\n```',
      answer: '[0, 1, 3]',
    },
  ],
  '7.3': [
    {
      id: '7.3-1',
      kind: 'multi',
      prompt:
        'Что, судя по параграфу, можно делать с функцией в Python? Выберите все верные ответы.',
      options: [
        {
          text: 'Сложить две функции через `+` и получить функцию, которая выполняет обе',
          correct: false,
        },
        {
          text: 'Вернуть её из другой функции через `return`',
          correct: true,
        },
        {
          text: 'Присвоить её переменной и вызывать через эту переменную',
          correct: true,
        },
        {
          text: 'Передать её в другую функцию как аргумент',
          correct: true,
        },
        {
          text: 'Вызвать её, написав имя без скобок: `say_hello`',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-2',
      kind: 'single',
      prompt: 'Чем отличается `message = say_hello` от `message = say_hello()`?',
      options: [
        {
          text: 'Обе записи вызывают функцию, но вторая дополнительно сохраняет её в переменную',
          correct: false,
        },
        {
          text: 'Первая запись вызывает функцию, а вторая ошибочна: скобки после имени при присваивании не ставят',
          correct: false,
        },
        {
          text: 'Разницы нет, скобки при присваивании необязательны',
          correct: false,
        },
        {
          text: 'Первая запись связывает переменную с самой функцией, не вызывая её; вторая вызывает функцию и сохраняет результат',
          correct: true,
        },
      ],
    },
    {
      id: '7.3-3',
      kind: 'single',
      prompt:
        'Что известно о параметре `operation` в момент определения `do_operation(a, b, operation)`?',
      options: [
        {
          text: 'Что это строка с названием операции, по которой функция выберет действие',
          correct: false,
        },
        {
          text: 'Только то, что это функция, которая принимает два параметра и возвращает результат; какая именно, станет ясно при вызове',
          correct: true,
        },
        {
          text: 'Что это число, результат операции над `a` и `b`, посчитанный заранее',
          correct: false,
        },
        {
          text: 'Что это функция `sum` или `multiply`: другие функции передать нельзя',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-4',
      kind: 'single',
      prompt: 'Зачем передавать одну функцию в другую в качестве параметра?',
      options: [
        {
          text: 'Так получаются более гибкие функции: одна и та же функция выполняет разные операции в зависимости от переданной',
          correct: true,
        },
        {
          text: 'Так переданная функция начинает выполняться быстрее',
          correct: false,
        },
        {
          text: 'Иначе функция не сможет вызвать другую функцию внутри своего тела',
          correct: false,
        },
        {
          text: 'Так переданная функция становится глобальной для всей программы',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-5',
      kind: 'single',
      prompt:
        'После `operation = select_operation(1)` что хранится в `operation`, если при `choice == 1` функция возвращает `sum`?',
      options: [
        {
          text: 'Результат сложения, посчитанный внутри `select_operation`',
          correct: false,
        },
        {
          text: 'Число 1, которое передали в `select_operation`',
          correct: false,
        },
        {
          text: 'Сама функция `sum`, и вызов `operation(10, 6)` равнозначен `sum(10, 6)`',
          correct: true,
        },
        {
          text: 'Строка `"sum"` с названием выбранной операции',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef hi():\n    print("Hi")\n    return "done"\n\nm = hi\nprint("start")\nm()\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\nHi\nstart\nHi\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\nstart\nHi\ndone\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\nstart\nHi\n```',
          correct: true,
        },
        {
          text: '`start`',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef hi():\n    print("Hi")\n    return "done"\n\nm = hi()\nprint(m)\n```',
      options: [
        {
          text: '`done`',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\nHi\ndone\n```',
          correct: true,
        },
        {
          text: '`Hi`',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\nHi\nHi\ndone\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef do_operation(a, b, operation):\n    result = operation(a, b)\n    print("result = " + str(result))\n\ndef sum(a, b):\n    return a + b\n\ndo_operation(5, 4, sum(5, 4))\n```',
      options: [
        {
          text: '`result = 9`',
          correct: false,
        },
        {
          text: 'Ошибка `TypeError`',
          correct: true,
        },
        {
          text: '`result = 18`',
          correct: false,
        },
        {
          text: '`9`',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-9',
      kind: 'multi',
      prompt: 'Какие из программ выведут `12`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef mul(a, b):\n    return a * b\n\nop = mul(3, 4)\nprint(op(3, 4))\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef mul(a, b):\n    return a * b\n\ndef apply(f):\n    return f(3, 4)\n\nprint(apply(mul(3, 4)))\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```python\ndef mul(a, b):\n    return a * b\n\nop = mul(3, 4)\nprint(op)\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef mul(a, b):\n    print(a * b)\n\nop = mul\nprint(op(3, 4))\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\ndef mul(a, b):\n    return a * b\n\nop = mul\nprint(op(3, 4))\n```',
          correct: true,
        },
        {
          text: 'Вариант Е\n\n```python\ndef mul(a, b):\n    return a * b\n\ndef apply(f):\n    return f(3, 4)\n\nprint(apply(mul))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.3-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef sum(a, b):\n    return a + b\n\ndef multiply(a, b):\n    return a * b\n\noperation = sum\nresult = operation(2, 3)\noperation = multiply\nprint(result, operation(2, 3))\n```',
      answer: '5 6',
    },
    {
      id: '7.3-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef sum(a, b):\n    return a + b\n\ndef subtract(a, b):\n    return a - b\n\ndef multiply(a, b):\n    return a * b\n\ndef select_operation(choice):\n    if choice == 1:\n        return sum\n    elif choice == 2:\n        return subtract\n    else:\n        return multiply\n\noperation = select_operation(0)\nprint(operation(10, 6))\n```',
      answer: '60',
    },
    {
      id: '7.3-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef twice(f, x):\n    return f(f(x))\n\ndef inc(x):\n    return x + 3\n\nprint(twice(inc, 1))\n```',
      answer: '7',
    },
  ],
  '7.4': [
    {
      id: '7.4-1',
      kind: 'single',
      prompt: 'Какую функцию нужно передать в `filter()` в качестве критерия?',
      options: [
        {
          text: 'Функцию, которая возвращает логическое значение `True` или `False`',
          correct: true,
        },
        {
          text: 'Функцию, которая возвращает новое значение для каждого элемента',
          correct: false,
        },
        {
          text: 'Функцию, которая возвращает номер подходящего элемента',
          correct: false,
        },
        {
          text: 'Функцию, которая возвращает готовый список отобранных элементов',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-2',
      kind: 'single',
      prompt: 'Что делает `map()`?',
      options: [
        {
          text: 'Применяет функцию к каждому элементу и сразу возвращает список результатов',
          correct: false,
        },
        {
          text: 'Отбирает элементы, для которых функция вернула `True`',
          correct: false,
        },
        {
          text: 'Применяет функцию к первому элементу и возвращает результат',
          correct: false,
        },
        {
          text: 'Применяет функцию к каждому элементу и возвращает итератор из результатов',
          correct: true,
        },
      ],
    },
    {
      id: '7.4-3',
      kind: 'single',
      prompt: 'Когда в `filter()` можно передать встроенный метод, например `str.isalpha`?',
      options: [
        {
          text: 'Всегда: `filter()` принимает только встроенные методы, свои функции туда не подходят',
          correct: false,
        },
        {
          text: 'Когда он принимает элементы нужного типа и возвращает логическое значение',
          correct: true,
        },
        {
          text: 'Только когда в программе нет своих функций с тем же именем',
          correct: false,
        },
        {
          text: 'Когда метод вызван со скобками: `filter(str.isalpha(), ...)`',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-4',
      kind: 'single',
      prompt:
        'В каком порядке выполняет действия строка `numbers = list(map(int, input().split()))`?',
      options: [
        {
          text: 'Считывает строку, разбивает по пробелам, превращает каждую часть в `int`, собирает в список',
          correct: true,
        },
        {
          text: 'Разбивает по пробелам, считывает строку, собирает в список, превращает его в `int`',
          correct: false,
        },
        {
          text: 'Считывает строку, собирает в список, превращает список в `int`, разбивает по пробелам',
          correct: false,
        },
        {
          text: 'Считывает строку, превращает её в `int`, разбивает по пробелам, собирает в список',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-5',
      kind: 'multi',
      prompt: 'Какие утверждения о `filter()` и `map()` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'В обе можно передать подходящий встроенный метод, например `str.isalpha` или `str.lower`',
          correct: true,
        },
        {
          text: 'Функцию в них передают со скобками: `map(square(), data)`',
          correct: false,
        },
        {
          text: 'Обе принимают функцию первым аргументом, а коллекцию вторым',
          correct: true,
        },
        {
          text: '`filter()` возвращает список, а `map()` итератор',
          correct: false,
        },
        {
          text: '`map()` оставляет только те элементы, для которых функция вернула `True`',
          correct: false,
        },
        {
          text: 'Обе возвращают итератор',
          correct: true,
        },
      ],
    },
    {
      id: '7.4-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nresult = filter(str.isalpha, "Py3.10!")\nprint(list(result))\n```',
      options: [
        {
          text: "`['P', 'y', '3', '1', '0']`",
          correct: false,
        },
        {
          text: "`['3', '.', '1', '0', '!']`",
          correct: false,
        },
        {
          text: "`['P', 'y']`",
          correct: true,
        },
        {
          text: "`'Py'`",
          correct: false,
        },
      ],
    },
    {
      id: '7.4-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nresult = map(str.lower, "AbC")\nprint(list(result))\n```',
      options: [
        {
          text: "`'abc'`",
          correct: false,
        },
        {
          text: "`['abc']`",
          correct: false,
        },
        {
          text: "`['a', 'b', 'c']`",
          correct: true,
        },
        {
          text: "`['A', 'b', 'C']`",
          correct: false,
        },
      ],
    },
    {
      id: '7.4-8',
      kind: 'multi',
      prompt: 'Какие из программ выведут `[2, 4]`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\nprint(list(map(int, "2 4".split())))\n```',
          correct: true,
        },
        {
          text: 'Вариант Б\n\n```python\ndef even(x):\n    return x % 2 == 0\n\nprint(list(map(even, [1, 2, 3, 4])))\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```python\nprint(list(map(int, "2 4")))\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```python\nprint(list(map(int, "24")))\n```',
          correct: true,
        },
        {
          text: 'Вариант Д\n\n```python\ndef even(x):\n    return x % 2 == 0\n\nprint(list(filter(even, [1, 2, 3, 4])))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.4-9',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef only_pos(x):\n    return x > 0\n\nprint(list(filter(only_pos, [0, -3, 4, 0, 2])))\n```',
      answer: '[4, 2]',
    },
    {
      id: '7.4-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef only_pos(x):\n    return x > 0\n\nprint(list(map(only_pos, [-1, 5, 0])))\n```',
      answer: '[False, True, False]',
    },
    {
      id: '7.4-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef square(x):\n    return x ** 2\n\nprint(list(map(square, range(4))))\n```',
      answer: '[0, 1, 4, 9]',
    },
    {
      id: '7.4-12',
      kind: 'input',
      prompt:
        'Пользователь ввёл строку `10 20 30`. Что выведет программа? Впишите ответ.\n\n```python\nnums = list(map(int, input().split()))\nprint(nums[1] + nums[2])\n```',
      answer: '50',
    },
  ],
  '7.5': [
    {
      id: '7.5-1',
      kind: 'single',
      prompt: 'Что такое лямбда-функции?',
      options: [
        {
          text: 'Функции, которые можно вызвать только один раз за всю программу',
          correct: false,
        },
        {
          text: 'Функции, которые вызывают сами себя',
          correct: false,
        },
        {
          text: 'Встроенные функции Python для фильтрации и сортировки',
          correct: false,
        },
        {
          text: 'Безымянные функции, которые чаще всего используют один раз, прямо на месте',
          correct: true,
        },
      ],
    },
    {
      id: '7.5-2',
      kind: 'single',
      prompt: 'Что пишется после двоеточия в лямбда-функции?',
      options: [
        {
          text: 'Имя, под которым функцию можно вызвать',
          correct: false,
        },
        {
          text: 'Условие, при котором функция будет вызвана',
          correct: false,
        },
        {
          text: 'Возвращаемое значение, без слова `return`',
          correct: true,
        },
        {
          text: 'Тело функции из нескольких строк, последняя с `return`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-3',
      kind: 'single',
      prompt: 'Что такое именованный аргумент `key` у `sorted()`?',
      options: [
        {
          text: 'Функция, которая изменяет элементы перед сортировкой, и в результат попадают изменённые значения',
          correct: false,
        },
        {
          text: 'Функция, которая вычисляет ключ для сравнения элементов; сами элементы в результате не меняются',
          correct: true,
        },
        {
          text: 'Номер элемента, с которого начинается сортировка',
          correct: false,
        },
        {
          text: 'Логическое значение: при `True` сортировка идёт по убыванию',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-4',
      kind: 'single',
      prompt: 'Зачем в ключе `(-len(line), line)` стоит минус перед `len`?',
      options: [
        {
          text: 'Чтобы весь результат шёл в обратном порядке: и по длине, и по алфавиту',
          correct: false,
        },
        {
          text: 'Чтобы длинные строки шли первыми, а при равной длине порядок оставался алфавитным',
          correct: true,
        },
        {
          text: 'Чтобы не учитывать пустые строки при сортировке',
          correct: false,
        },
        {
          text: 'Чтобы короткие строки шли первыми, а при равной длине по алфавиту в обратном порядке',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-5',
      kind: 'single',
      prompt:
        'Что параграф говорит о генераторных выражениях как об альтернативе `map()` и `filter()`?',
      options: [
        {
          text: 'Они умеют только отбирать элементы, но не преобразовывать их',
          correct: false,
        },
        {
          text: 'Они работают только со списками, поэтому `map()` и `filter()` универсальнее',
          correct: false,
        },
        {
          text: 'Они часто проще и нагляднее; Гвидо ван Россум предлагал отказаться от `map()` и `filter()` в их пользу',
          correct: true,
        },
        {
          text: 'Это устаревший способ, который Гвидо ван Россум предлагал заменить на `map()` и `filter()`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-6',
      kind: 'single',
      prompt:
        'Какое выражение даёт тот же список, что `list(map(lambda x: x * 2, filter(lambda x: x > 0, data)))`?',
      options: [
        {
          text: '`[x * 2 > 0 for x in data]`',
          correct: false,
        },
        {
          text: '`[x > 0 for x in data if x * 2]`',
          correct: false,
        },
        {
          text: '`[x * 2 for x in data if x > 0]`',
          correct: true,
        },
        {
          text: '`[x for x in data if x * 2 > 0]`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-7',
      kind: 'multi',
      prompt:
        'Какие из этих функций принимают именованный аргумент `key`? Выберите все верные ответы.',
      options: [
        {
          text: '`min()`',
          correct: true,
        },
        {
          text: '`sort()`',
          correct: true,
        },
        {
          text: '`map()`',
          correct: false,
        },
        {
          text: '`sorted()`',
          correct: true,
        },
        {
          text: '`max()`',
          correct: true,
        },
        {
          text: '`filter()`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nlines = ["ba", "abc", "ab", "b"]\nprint(sorted(lines, key=lambda line: (len(line), line)))\n```',
      options: [
        {
          text: "`['b', 'ba', 'ab', 'abc']`",
          correct: false,
        },
        {
          text: "`['b', 'ab', 'ba', 'abc']`",
          correct: true,
        },
        {
          text: "`['ab', 'abc', 'b', 'ba']`",
          correct: false,
        },
        {
          text: "`['abc', 'ab', 'ba', 'b']`",
          correct: false,
        },
      ],
    },
    {
      id: '7.5-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnums = ["10", "9", "100"]\nprint(sorted(nums, key=lambda s: int(s)))\n```',
      options: [
        {
          text: "`['9', '10', '100']`",
          correct: true,
        },
        {
          text: '`[9, 10, 100]`',
          correct: false,
        },
        {
          text: "`['100', '10', '9']`",
          correct: false,
        },
        {
          text: "`['10', '100', '9']`",
          correct: false,
        },
      ],
    },
    {
      id: '7.5-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nprint(list(map(lambda x: x > 2, [1, 2, 3, 4])))\n```',
      answer: '[False, False, True, True]',
    },
    {
      id: '7.5-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nresult = filter(lambda x: x < 0, [3, -1, 0, -5])\nprint(", ".join(str(x) for x in result))\n```',
      answer: '-1, -5',
    },
    {
      id: '7.5-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nwords = ["cat", "ox", "frog", "bird"]\nprint(max(words, key=lambda w: (len(w), w)))\n```',
      answer: 'frog',
    },
  ],
  '7.6': [
    {
      id: '7.6-1',
      kind: 'single',
      prompt: 'Какие два шага нужны, чтобы правильно составить рекурсивную функцию?',
      options: [
        {
          text: 'Задать базовый случай и лямбда-функцию для следующего шага',
          correct: false,
        },
        {
          text: 'Задать рекурсивное правило и глобальный счётчик вызовов',
          correct: false,
        },
        {
          text: 'Задать базовый случай и рекурсивное правило',
          correct: true,
        },
        {
          text: 'Задать начальное значение и цикл, который его изменяет',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-2',
      kind: 'single',
      prompt: 'Что задаёт рекурсивное правило?',
      options: [
        {
          text: 'Сколько раз функция должна вызвать саму себя',
          correct: false,
        },
        {
          text: 'Что вернуть при простейшем значении аргумента',
          correct: false,
        },
        {
          text: 'Как вычислить результат на основе значения функции от меньшего аргумента',
          correct: true,
        },
        {
          text: 'Как вычислить результат для всех значений сразу, без вызовов функции',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-3',
      kind: 'single',
      prompt: 'Какое ограничение рекурсивного подхода упоминается в параграфе?',
      options: [
        {
          text: 'Рекурсивный код получается длиннее, чем код с циклом',
          correct: false,
        },
        {
          text: 'Рекурсия работает только с целыми числами',
          correct: false,
        },
        {
          text: 'Рекурсивная функция может вернуть результат только через `print`',
          correct: false,
        },
        {
          text: 'Ограничения по производительности',
          correct: true,
        },
      ],
    },
    {
      id: '7.6-4',
      kind: 'single',
      prompt: 'Какое утверждение о двух версиях факториала из параграфа верно?',
      options: [
        {
          text: 'Версия с циклом императивная: в ней расписано, как получить результат; рекурсивная декларативная: она повторяет правило n! = (n − 1)! × n',
          correct: true,
        },
        {
          text: 'Обе версии декларативные, потому что обе возвращают результат через `return`',
          correct: false,
        },
        {
          text: 'Версия с циклом декларативная: в ней описано, что нужно получить; рекурсивная императивная: в ней по шагам расписан процесс',
          correct: false,
        },
        {
          text: 'Рекурсивная версия императивная, потому что функция много раз вызывает сама себя',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-5',
      kind: 'multi',
      prompt: 'Какие утверждения верны по параграфу о рекурсии? Выберите все верные ответы.',
      options: [
        {
          text: 'Рекурсивная версия факториала ближе к декларативному стилю',
          correct: true,
        },
        {
          text: 'Рекурсивная функция в процессе работы вызывает саму себя',
          correct: true,
        },
        {
          text: 'Рекурсивное правило задаёт, сколько раз функция вызовет саму себя',
          correct: false,
        },
        {
          text: 'Рекурсивная версия всегда работает быстрее версии с циклом',
          correct: false,
        },
        {
          text: 'Базовый случай задаёт результат для простейшего значения аргумента',
          correct: true,
        },
        {
          text: 'Императивный стиль описывает, что нужно получить, а не как',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-6',
      kind: 'input',
      prompt:
        'Случай, в котором рекурсивная функция сразу возвращает результат, не вызывая саму себя, называется ... случаем. Впишите пропущенное слово.',
      answer: 'базовым',
    },
    {
      id: '7.6-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    print(n)\n    return f(n - 1)\n\nf(3)\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\n3\n2\n1\n```',
          correct: true,
        },
        {
          text: 'Вариант Б\n\n```pyout\n3\n2\n1\n0\n```',
          correct: false,
        },
        {
          text: '`3`',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\n1\n2\n3\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef f(n):\n    if n == 0:\n        return\n    f(n - 1)\n    print(n)\n\nf(3)\n```',
      options: [
        {
          text: '`3`',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\n3\n2\n1\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n0\n1\n2\n3\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\n1\n2\n3\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.6-9',
      kind: 'multi',
      prompt: 'Какие из программ выведут `6`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef f(n):\n    r = 1\n    for i in range(1, n):\n        r *= i\n    return r\n\nprint(f(3))\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef f(n):\n    if n == 1:\n        return 1\n    return f(n - 1) * n\n\nprint(f(3))\n```',
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    return f(n - 1) + n\n\nprint(f(3))\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    return f(n - 1) * n\n\nprint(f(3))\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\ndef f(n):\n    if n == 0:\n        return 1\n    return f(n - 1) * (n - 1)\n\nprint(f(3))\n```',
          correct: false,
        },
        {
          text: 'Вариант Е\n\n```python\ndef f(n):\n    if n == 0:\n        return 1\n    return f(n - 1) * n\n\nprint(f(3))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.6-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    return f(n - 1) + n\n\nprint(f(4))\n```',
      answer: '10',
    },
    {
      id: '7.6-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef s(n):\n    if n < 10:\n        return n\n    return s(n // 10) + n % 10\n\nprint(s(1234))\n```',
      answer: '10',
    },
    {
      id: '7.6-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef rev(s):\n    if s == "":\n        return ""\n    return rev(s[1:]) + s[0]\n\nprint(rev("abc"))\n```',
      answer: 'cba',
    },
  ],
  '8.1': [
    {
      id: '8.1-1',
      kind: 'single',
      prompt: 'Что возвращает метод `read()`?',
      options: [
        {
          text: 'Только первую строку файла вместе с переносом `\\n`',
          correct: false,
        },
        {
          text: 'Одну строку со всем содержимым файла, переносы `\\n` остаются внутри неё',
          correct: true,
        },
        {
          text: 'Список строк файла, каждая строка отдельным элементом',
          correct: false,
        },
        {
          text: 'Одну строку со всем содержимым файла, переносы `\\n` из неё удалены',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-2',
      kind: 'single',
      prompt: 'Файл открыт, и `read()` уже вызван один раз. Что вернёт второй вызов `read()`?',
      options: [
        {
          text: 'Пустую строку `""`: указатель уже в конце файла',
          correct: true,
        },
        {
          text: 'Снова всё содержимое файла: `read()` каждый раз читает с начала',
          correct: false,
        },
        {
          text: 'Ошибку: файл можно прочитать только один раз',
          correct: false,
        },
        {
          text: 'Последнюю строку файла',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-3',
      kind: 'multi',
      prompt: 'Какие утверждения о методе `readline()` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Каждый следующий вызов считывает следующую непрочитанную строку',
          correct: true,
        },
        {
          text: 'Он убирает символ `\\n` в конце строки',
          correct: false,
        },
        {
          text: 'Его удобно применять, когда количество строк в файле точно известно',
          correct: true,
        },
        {
          text: 'Он возвращает список из одной строки',
          correct: false,
        },
        {
          text: 'Он считывает одну строку файла вместе с символом `\\n` в конце',
          correct: true,
        },
        {
          text: 'Дойдя до конца файла, он снова начинает читать с первой строки',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-4',
      kind: 'single',
      prompt: 'В каком случае особенно удобно построчное чтение циклом `for line in file`?',
      options: [
        {
          text: 'Когда строки файла нужно прочитать в обратном порядке',
          correct: false,
        },
        {
          text: 'Когда файл нужно прочитать целиком одной строкой',
          correct: false,
        },
        {
          text: 'Когда количество строк в файле заранее неизвестно',
          correct: true,
        },
        {
          text: 'Когда в файле ровно одна строка',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-5',
      kind: 'multi',
      prompt: 'Какие утверждения о методе `readlines()` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Он возвращает список, в котором каждая строка файла отдельный элемент',
          correct: true,
        },
        {
          text: 'Он удаляет символы `\\n` из строк',
          correct: false,
        },
        {
          text: 'Он возвращает итератор, который нужно обернуть в `list()`',
          correct: false,
        },
        {
          text: 'Он читает только первую строку файла',
          correct: false,
        },
        {
          text: 'Он даёт тот же список, что и цикл `for line in file` с `append(line)`',
          correct: true,
        },
      ],
    },
    {
      id: '8.1-6',
      kind: 'single',
      prompt:
        'В каком случае в `open()` достаточно указать только имя файла, например `open("names.txt")`?',
      options: [
        {
          text: 'Когда в имени файла нет русских букв',
          correct: false,
        },
        {
          text: 'Всегда: Python сам найдёт файл на диске по имени',
          correct: false,
        },
        {
          text: 'Когда у файла расширение `.txt`',
          correct: false,
        },
        {
          text: 'Когда файл лежит в той же папке, что и программа `.py`',
          correct: true,
        },
      ],
    },
    {
      id: '8.1-7',
      kind: 'single',
      prompt: 'Почему в пути к файлу вместо обратного слэша `\\` советуют писать обычный `/`?',
      options: [
        {
          text: 'Обратный слэш работает только на macOS',
          correct: false,
        },
        {
          text: 'С `/` файл открывается быстрее',
          correct: false,
        },
        {
          text: '`\\` вместе со следующим символом может прочитаться как особый символ, например `\\n` в `C:\\Users\\new_folder`',
          correct: true,
        },
        {
          text: 'С `\\` Python ищет файл только в папке с программой',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-8',
      kind: 'input',
      prompt:
        'Какая ошибка возникнет, если файла по указанному в `open()` пути нет? Впишите её название.',
      answer: 'FileNotFoundError',
    },
    {
      id: '8.1-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\nФайл `numbers.txt`:\n\n```pyplain\n3\n8\n5\n10\n```\n\n```python\ndata = open("numbers.txt").readlines()\nprint(data[0] + data[1])\n```',
      options: [
        {
          text: '`11`',
          correct: false,
        },
        {
          text: 'Ошибка `TypeError`',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n3\n8\n```',
          correct: true,
        },
        {
          text: '`38`',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\nf = open("names.txt")\nf.readline()\ns = f.readline()\nprint(len(s))\n```',
      answer: '6',
    },
    {
      id: '8.1-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\nn = 0\nfor line in open("names.txt"):\n    n += 1\nprint(n, line)\n```',
      answer: '5 Денис',
    },
    {
      id: '8.1-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\nФайл `numbers.txt`:\n\n```pyplain\n3\n8\n5\n10\n```\n\n```python\nnums = [int(i) for i in open("numbers.txt")]\nprint(max(nums) - min(nums))\n```',
      answer: '7',
    },
  ],
  '9.1': [
    {
      id: '9.1-1',
      kind: 'single',
      prompt: 'Как в параграфе делятся модули Python?',
      options: [
        {
          text: 'Модули для ЕГЭ, модули для сайтов и модули для игр',
          correct: false,
        },
        {
          text: 'Встроенные функции, методы и пользовательские модули',
          correct: false,
        },
        {
          text: 'Модули стандартной библиотеки, внешние (сторонние) и пользовательские',
          correct: true,
        },
        {
          text: 'Стандартные модули и модули, которые нельзя импортировать',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-2',
      kind: 'multi',
      prompt:
        'Какие из этих модулей относятся к стандартной библиотеке Python? Выберите все верные ответы.',
      options: [
        {
          text: '`random`',
          correct: true,
        },
        {
          text: 'Модуль, который вы сами написали для расчёта объёма банок',
          correct: false,
        },
        {
          text: 'Модуль для работы с нейросетями, скачанный из интернета и установленный',
          correct: false,
        },
        {
          text: '`datetime`',
          correct: true,
        },
        {
          text: '`math`',
          correct: true,
        },
      ],
    },
    {
      id: '9.1-3',
      kind: 'single',
      prompt:
        'Чем различается обращение к функции после `import message` и после `from message import print_message`?',
      options: [
        {
          text: 'Разницы нет: в обоих случаях можно писать и так, и так',
          correct: false,
        },
        {
          text: 'После `import message` пишут `message.print_message()`, после `from ... import` можно `print_message()` напрямую',
          correct: true,
        },
        {
          text: 'После `import message` функцию вызывают напрямую, а после `from ... import` через имя модуля',
          correct: false,
        },
        {
          text: 'После `from ... import` функцию нельзя вызвать, она доступна только для чтения',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-4',
      kind: 'multi',
      prompt:
        'Почему не рекомендуется писать `from some_module import *`? Выберите все верные ответы.',
      options: [
        {
          text: 'Если в программе уже есть объект с таким именем, он будет перезаписан',
          correct: true,
        },
        {
          text: 'Такой импорт затрудняет чтение и отладку кода',
          correct: true,
        },
        {
          text: 'После такого импорта функции модуля вызываются только через имя модуля',
          correct: false,
        },
        {
          text: 'Так можно импортировать только пользовательские модули',
          correct: false,
        },
        {
          text: 'Так импортируется только первая функция модуля',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-5',
      kind: 'multi',
      prompt: 'Зачем при импорте задают псевдонимы через `as`? Выберите все верные ответы.',
      options: [
        {
          text: 'Чтобы избежать конфликта с уже существующими именами в программе',
          correct: true,
        },
        {
          text: 'Чтобы дать имя, которое кажется более описательным',
          correct: true,
        },
        {
          text: 'Чтобы модуль работал быстрее',
          correct: false,
        },
        {
          text: 'Чтобы сократить слишком длинное имя',
          correct: true,
        },
        {
          text: 'Чтобы импортировать сразу все объекты модуля',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-6',
      kind: 'single',
      prompt: 'Какие модули понадобятся на ЕГЭ, судя по параграфу?',
      options: [
        {
          text: 'Свои пользовательские модули, которые нужно написать заранее',
          correct: false,
        },
        {
          text: 'Только сторонние модули, скачанные из интернета',
          correct: false,
        },
        {
          text: 'Встроенные, уже реализованные модули, например `math` и `itertools`; свои создавать не нужно',
          correct: true,
        },
        {
          text: 'Никакие: на ЕГЭ импорт запрещён',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-7',
      kind: 'input',
      prompt:
        'Каким ключевым словом задают псевдоним при импорте, например `import message ... mes`? Впишите слово.',
      answer: 'as',
    },
    {
      id: '9.1-8',
      kind: 'single',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа?\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nimport message as mes\nprint(message.hello)\n```',
      options: [
        {
          text: '`mes`',
          correct: false,
        },
        {
          text: 'Ошибка `NameError`',
          correct: true,
        },
        {
          text: '`Hello all`',
          correct: false,
        },
        {
          text: '`Message: Hello all`',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-9',
      kind: 'multi',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Какие из программ выведут `Message: OK`? Выберите все верные ответы.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```',
      options: [
        {
          text: 'Вариант А\n\n```python\nfrom message import print_message\nprint_message("OK")\n```',
          correct: true,
        },
        {
          text: 'Вариант Б\n\n```python\nfrom message import print_message\nmessage.print_message("OK")\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```python\nfrom message import print_message as show\nprint_message("OK")\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```python\nimport message\nmessage.print_message("OK")\n```',
          correct: true,
        },
        {
          text: 'Вариант Д\n\n```python\nimport message as m\nm.print_message("OK")\n```',
          correct: true,
        },
        {
          text: 'Вариант Е\n\n```python\nimport message\nprint_message("OK")\n```',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-10',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите ответ.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nfrom message import print_message as display\ndisplay("Hi")\n```',
      answer: 'Message: Hi',
    },
    {
      id: '9.1-11',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите ответ.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nhello = "Привет"\nfrom message import *\nprint(hello)\n```',
      answer: 'Hello all',
    },
    {
      id: '9.1-12',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите ответ.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nfrom message import hello as welcome\nhello = "Bye"\nprint(welcome, hello)\n```',
      answer: 'Hello all Bye',
    },
  ],
};
