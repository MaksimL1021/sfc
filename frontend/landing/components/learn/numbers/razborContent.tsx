/**
 * Демо-контент разбора работы: 22 задачи с реальными условиями, кодом-решением и ответом.
 * Условия рендерятся нативно (формулы вёрсткой, графики — SVG, таблицы — <table>), без
 * растровых картинок. Пока это фикстура макета; в боевой версии контент придёт из базы.
 */
import { type ReactNode } from 'react';

import styles from './NumberScreen.module.css';

export type RazborTask = { code: string; answer: string; tc: string };

export const RAZBOR_COUNT = 6;

/** База кодов-решений (реальные для №17), из неё циклически собираем 22 задачи. */
const BASE_CODE = [
  `for n in range(1, 10000):\n    r = bin(n)[2:]\n    if n % 2 == 0:\n        r = '10' + r\n    else:\n        r = '1' + r + '01'\n    r = int(r, 2)\n    if r < 30:\n        print(n)`,
  `data = list(map(int, open('17.txt')))\nbest = 0\nfor a, b in zip(data, data[1:]):\n    if a * b % 26 == 0:\n        best = max(best, a * b)\nprint(best)`,
  `data = list(map(int, open('17.txt')))\ncnt = 0\nfor i in range(len(data) - 2):\n    if sum(data[i:i + 3]) % 3 == 0:\n        cnt += 1\nprint(cnt)`,
  `def ok(n):\n    for d in str(n):\n        if d != '0' and n % int(d):\n            return False\n    return True\n\ndata = list(map(int, open('17.txt')))\nprint(max(x for x in data if ok(x)))`,
  `data = list(map(int, open('17.txt')))\nprint(sum(1 for x in data if x % 19 == 0 and x % 7 != 0))`,
  `data = list(map(int, open('17.txt')))\ndiv = [x for x in data if x % 13 == 0]\nprint(len(div), max(div))`,
];

const ANSWERS = [
  '6',
  '8 930',
  '57',
  '936',
  '58',
  '1 342',
  '327',
  '4 118',
  '69',
  '512',
  '183',
  '2 640',
  '95',
  '806',
  '244',
  '7 015',
  '61',
  '1 190',
  '408',
  '52',
  '973',
  '3 366',
];

/** Один таймкод на задачу — момент, где в видео начинается её разбор. */
function startTime(k: number): string {
  const sec = 30 + k * 37;
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export const RAZBOR_TASKS: RazborTask[] = Array.from({ length: RAZBOR_COUNT }, (_, k) => ({
  code: BASE_CODE[k % BASE_CODE.length],
  answer: ANSWERS[k % ANSWERS.length],
  tc: startTime(k),
}));

/** Иллюстрация к №27: три кластера точек-звёзд на координатной плоскости (нативный SVG). */
function Scatter() {
  const W = 540;
  const H = 340;
  const mL = 32;
  const mR = 14;
  const mT = 14;
  const mB = 26;
  const pw = W - mL - mR;
  const ph = H - mT - mB;
  const sx = (x: number) => mL + (x / 8) * pw;
  const sy = (y: number) => mT + (1 - y / 10) * ph;
  let s = 987654321;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const g = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const clusters = [
    { cx: 2.4, cy: 9.0, sdx: 0.72, sdy: 0.3, n: 120 },
    { cx: 6.0, cy: 5.4, sdx: 0.62, sdy: 0.28, n: 110 },
    { cx: 1.6, cy: 1.1, sdx: 0.86, sdy: 0.32, n: 130 },
  ];
  const dots: [number, number][] = [];
  for (const c of clusters) {
    for (let i = 0; i < c.n; i++) {
      const x = c.cx + g() * c.sdx;
      const y = c.cy + g() * c.sdy;
      if (x < 0 || x > 8 || y < 0 || y > 10) continue;
      dots.push([sx(x), sy(y)]);
    }
  }
  const grid: ReactNode[] = [];
  for (let gx = 0; gx <= 8; gx++) {
    grid.push(<line key={`vx${gx}`} x1={sx(gx)} y1={mT} x2={sx(gx)} y2={H - mB} />);
    grid.push(
      <text key={`vt${gx}`} x={sx(gx)} y={H - mB + 15} className={styles.tk}>
        {gx}
      </text>,
    );
  }
  for (let gy = 0; gy <= 10; gy++) {
    grid.push(<line key={`hy${gy}`} x1={mL} y1={sy(gy)} x2={W - mR} y2={sy(gy)} />);
    grid.push(
      <text key={`ht${gy}`} x={mL - 6} y={sy(gy) + 3} className={`${styles.tk} ${styles.ty}`}>
        {gy}
      </text>,
    );
  }
  return (
    <svg
      className={styles.scatter}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Иллюстрация: точки-звёзды образуют три кластера на координатной плоскости"
    >
      <g className={styles.grid}>{grid}</g>
      <g className={styles.pts}>
        {dots.map(([x, y], i) => (
          <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={2} />
        ))}
      </g>
    </svg>
  );
}

/** №3: таблица смежности «схема дорог» (native table) — точная транскрипция задания. */
function RoadsTable() {
  const adj: Record<number, number[]> = {
    1: [3, 4, 5],
    2: [4, 6, 7],
    3: [1, 4],
    4: [1, 2, 3, 5, 6, 7],
    5: [1, 4, 7],
    6: [2, 4],
    7: [2, 4, 5],
  };
  const nums = [1, 2, 3, 4, 5, 6, 7];
  return (
    <table className={styles.roads}>
      <thead>
        <tr>
          <th className={styles.corner} rowSpan={2} colSpan={2} />
          <th className={styles.grp} colSpan={7}>
            Номер пункта
          </th>
        </tr>
        <tr>
          {nums.map((c) => (
            <th key={c} className={styles.hnum}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {nums.map((r) => (
          <tr key={r}>
            {r === 1 && (
              <th className={styles.vlabel} rowSpan={7}>
                <span>Номер пункта</span>
              </th>
            )}
            <th className={`${styles.hnum} ${styles.rlabel}`}>{r}</th>
            {nums.map((c) =>
              r === c ? (
                <td key={c} className={styles.diag} />
              ) : (
                <td key={c}>{adj[r].includes(c) ? '∗' : ''}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** №3: схема дорог как граф (native SVG). Хаб G + путь по периметру (согласовано с таблицей). */
function RoadsGraph() {
  const pos: Record<string, [number, number]> = {
    A: [120, 58],
    F: [340, 58],
    B: [64, 188],
    E: [396, 188],
    C: [140, 300],
    D: [320, 300],
    G: [230, 176],
  };
  const edges: [string, string][] = [
    ['G', 'A'],
    ['G', 'F'],
    ['G', 'B'],
    ['G', 'E'],
    ['G', 'C'],
    ['G', 'D'],
    ['A', 'F'],
    ['F', 'E'],
    ['E', 'D'],
    ['D', 'C'],
    ['C', 'B'],
  ];
  const lab: Record<string, [number, number]> = {
    A: [-15, -7],
    F: [11, -7],
    B: [-17, 3],
    E: [12, 5],
    C: [-4, 25],
    D: [4, 25],
    G: [15, -5],
  };
  return (
    <svg
      className={styles.graph}
      viewBox="0 0 460 340"
      role="img"
      aria-label="Схема дорог: граф с вершинами A–G"
    >
      <g className={styles.edges}>
        {edges.map(([a, b], i) => (
          <line key={i} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} />
        ))}
      </g>
      <g className={styles.nodes}>
        {Object.entries(pos).map(([k, [x, y]]) => (
          <g key={k}>
            <circle cx={x} cy={y} r={3.5} />
            <text x={x + lab[k][0]} y={y + lab[k][1]}>
              {k}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Условие задачи по индексу: 1 — двоичный алгоритм, 2 — кластеры (формула + график),
 *  3 — схема дорог (таблица + граф), остальные — заглушка. */
export function TaskCondition({ index }: { index: number }) {
  if (index === 0) {
    return (
      <>
        <p>
          На вход алгоритма подаётся натуральное число N. Алгоритм строит по нему новое число R
          следующим образом.
          <br />
          1. Строится двоичная запись числа N.
          <br />
          2. Далее эта запись обрабатывается по следующему правилу:
          <br />
          а) если число чётное, то к двоичной записи числа слева дописывается 10;
          <br />
          б) если число нечётное, то к двоичной записи числа слева дописывается 1 и справа
          дописывается 01
          <br />
          Полученная таким образом запись является двоичной записью искомого числа R.
          <br />
          3. Результат переводится в десятичную систему и выводится на экран.
          <br />
          Например, для исходного числа 4<sub>10</sub> = 100<sub>2</sub> результатом является число
          20
          <sub>10</sub> = 10100<sub>2</sub>, а для исходного числа 5<sub>10</sub> = 101<sub>2</sub>{' '}
          это число 53<sub>10</sub> = 110101<sub>2</sub>.
        </p>
        <p>
          Укажите максимальное число N, после обработки которого с помощью этого алгоритма
          получается число R, меньшее, чем 30. В ответе запишите это число в десятичной системе
          счисления.
        </p>
      </>
    );
  }
  if (index === 1) {
    return (
      <>
        <p>
          Фрагмент звёздного неба спроецирован на плоскость с декартовой системой координат. Учёный
          решил провести кластеризацию полученных точек, являющихся изображениями звёзд, то есть
          разбить их множество на N непересекающихся непустых подмножеств (кластеров), таких что
          точки каждого подмножества лежат внутри прямоугольника со сторонами длиной H и W, причём
          эти прямоугольники между собой не пересекаются. Стороны прямоугольников не обязательно
          параллельны координатным осям.
        </p>
        <p>
          Гарантируется, что такое разбиение существует и единственно для заданных размеров
          прямоугольников.
        </p>
        <p>
          Будем называть центром кластера точку этого кластера, сумма расстояний от которой до всех
          остальных точек кластера минимальна. Для каждого кластера гарантируется единственность его
          центра. Расстояние между двумя точками на плоскости <i>A</i>(<i>x</i>
          <sub>1</sub>, <i>y</i>
          <sub>1</sub>) и <i>B</i>(<i>x</i>
          <sub>2</sub>, <i>y</i>
          <sub>2</sub>) вычисляется по формуле:{' '}
          <span className={styles.math}>
            <i>d</i>(<i>A</i>, <i>B</i>) ={' '}
            <span className={styles.sqrt}>
              <span className={styles.rad}>
                (<i>x</i>
                <sub>2</sub> − <i>x</i>
                <sub>1</sub>)<sup>2</sup> + (<i>y</i>
                <sub>2</sub> − <i>y</i>
                <sub>1</sub>)<sup>2</sup>
              </span>
            </span>
          </span>
        </p>
        <p>
          В файле A хранятся данные о звёздах двух кластеров, где H = 6, W = 6 для каждого кластера.
          В каждой строке записана информация о расположении на карте одной звезды: сначала
          координата x, затем координата y. Значения даны в условных единицах. Известно, что
          количество звёзд не превышает 1000.
        </p>
        <p>
          В файле B хранятся данные о звёздах трёх кластеров, где H = 9, W = 9 для каждого кластера.
          Известно, что количество звёзд не превышает 10 000. Структура хранения информации о
          звездах в файле B аналогична файлу A.
        </p>
        <p>
          Для каждого файла определите координаты центра каждого кластера, затем вычислите два
          числа:{' '}
          <span className={styles.math}>
            <i>P</i>
            <sub>x</sub>
          </span>{' '}
          — среднее арифметическое абсцисс центров кластеров, и{' '}
          <span className={styles.math}>
            <i>P</i>
            <sub>y</sub>
          </span>{' '}
          — среднее арифметическое ординат центров кластеров.
        </p>
        <p>
          В ответе запишите четыре числа: в первой строке сначала абсолютное значение целой части
          произведения{' '}
          <span className={styles.math}>
            <i>P</i>
            <sub>x</sub> × 10000
          </span>
          , затем абсолютное значение целой части произведения{' '}
          <span className={styles.math}>
            <i>P</i>
            <sub>y</sub> × 10000
          </span>{' '}
          для файла A, во второй строке — аналогичные данные для файла B.
        </p>
        <p>Возможные данные одного из файлов иллюстрированы графиком.</p>
        <p className={styles.strong}>
          Внимание! График приведён в иллюстративных целях для произвольных значений, не имеющих
          отношения к заданию.
        </p>
        <p className={styles.strong}>
          Для выполнения задания используйте данные из прилагаемого файла.
        </p>
        <figure className={styles.figure}>
          <Scatter />
        </figure>
      </>
    );
  }
  if (index === 2) {
    return (
      <>
        <p>
          На рисунке изображена схема дорог N-ского района. В таблице звёздочкой обозначено наличие
          дороги из одного населённого пункта в другой. Отсутствие звёздочки означает, что такой
          дороги нет.
        </p>
        <div className={styles.schema}>
          <div className={styles.schemaTable}>
            <RoadsTable />
          </div>
          <figure className={`${styles.figure} ${styles.figureGraph}`}>
            <RoadsGraph />
          </figure>
        </div>
        <p>
          Каждому населённому пункту на схеме соответствует номер в таблице, но неизвестно, какой
          именно номер. Определите, какие номера в таблице могут соответствовать населённым пунктам
          D и E на схеме. В ответе запишите эти два номера в возрастающем порядке без пробелов и
          разделителей.
        </p>
      </>
    );
  }
  return (
    <p>
      Условие задачи {index + 1} появится здесь. В боевой версии сюда подставляется текст условия из
      базы (формулы, таблицы и рисунки).
    </p>
  );
}
