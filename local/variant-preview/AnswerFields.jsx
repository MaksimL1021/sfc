// Labels follow the wording of this local KIM.
const headings = {
  17: ['Количество троек', 'Макс. сумма'],
  18: ['Макс. сумма', 'Мин. сумма'],
  20: ['Первое S', 'Второе S'],
  25: ['Число', 'Мин. делитель'],
  26: ['Номер устройства', 'Устройств ниже'],
};

function moveBetweenCells(event) {
  const { key, target } = event;
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key) ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      !target.matches('.multiCell input')) return;

  event.preventDefault();
  const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
  const sign = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
  const origin = target.getBoundingClientRect();
  let nearest;
  let shortest = Infinity;
  for (const input of event.currentTarget.querySelectorAll('.multiCell input')) {
    const rect = input.getBoundingClientRect();
    const aligned = horizontal
      ? rect.top < origin.bottom && rect.bottom > origin.top
      : rect.left < origin.right && rect.right > origin.left;
    const distance = sign * (horizontal ? rect.left - origin.left : rect.top - origin.top);
    if (aligned && distance > 0 && distance < shortest) {
      nearest = input;
      shortest = distance;
    }
  }
  if (nearest) {
    nearest.focus();
    nearest.setSelectionRange(nearest.value.length, nearest.value.length);
  }
}

export function AnswerFields({ task, value, change, save, locked, fileLinks }) {
  if (task.columns === 1 && task.rows === 1) {
    return <input aria-label="Ваш ответ" value={value} maxLength={2048} readOnly={locked}
      onKeyDown={e => { if (e.key === 'Enter' && !locked) save(); }}
      onChange={e => change(e.target.value)}/>;
  }
  const lines = value.split('\n');
  const grid = Array.from({length: task.rows}, (_, r) => {
    const cells = (lines[r] || '').split(' ');
    return Array.from({length: task.columns}, (_, c) => cells[c] || '');
  });
  function writeGrid(next) {
    while (next.length && next.at(-1).every(cell => !cell)) next.pop();
    change(next.map(row => row.join(' ')).join('\n'));
  }
  function paste(event, row, col) {
    const text = event.clipboardData.getData('text').replace(/(?:\r\n|\r|\n)+$/, '');
    if (!/[\s,;]/.test(text)) return;
    event.preventDefault();
    const next = grid.map(r => [...r]);
    text.split(/\r\n|\r|\n/).slice(0, task.rows - row).forEach((line, i) => {
      (line.includes('\t') ? line.split('\t') : line.trim().split(/[ ,;]+/)).slice(0, task.columns - col).forEach((cell, j) => {
        next[row + i][col + j] = cell.trim().slice(0, 60);
      });
    });
    writeGrid(next);
  }
  const isList = Number(task.number) === 25;
  const labels = headings[task.number];
  const filePair = Number(task.number) === 27;
  return <div onKeyDown={moveBetweenCells} className={filePair ? "multiAnswer pairedFiles" : "multiAnswer"}>
    {grid.map((row,r) => <div className="matrixGroup" key={r}>
      {filePair && fileLinks[r]}
      <div className="multiRow">
      {isList && <span className="rowIndex">{r + 1}</span>}
      {row.map((cell,c) => {
        const label = filePair ? (r === 0 ? ['P₁ × 10 000', 'P₂ × 10 000'] : ['Q₁', 'Q₂'])[c] : labels?.[c] || String(c+1);
        return <label key={c} className="multiCell">
          <input aria-label={filePair ? `Файл ${r === 0 ? 'А' : 'Б'}, ${label}` : `Строка ${r+1}, ${label}`}
            inputMode="numeric" value={cell} readOnly={locked} maxLength={60}
            onPaste={e => { if (!locked) paste(e,r,c); }}
            onKeyDown={e => { if (e.key === 'Enter' && !locked) save(); }}
            onChange={e => {
              const next = grid.map(line => [...line]);
              next[r][c] = e.target.value.replace(/\s/g,'');
              writeGrid(next);
            }}/>
        </label>;
      })}
      </div>
    </div>)}
  </div>;
}
