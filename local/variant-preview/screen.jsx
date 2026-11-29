import { MarkerStudy } from './MarkerStudy';
import { DesignBar, Counter, Results, ResultHeader } from './Designs';
import { AnswerFields } from './AnswerFields';
import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../frontend/landing/app/globals.css';
import { Stepper, WorkTaskCard } from '../../frontend/landing/components/learn/numbers/WorkTaskCard';
import { WorkMedia } from '../../frontend/landing/components/learn/numbers/WorkMedia';
import { WorkTitle } from '../../frontend/landing/components/learn/numbers/WorkTitle';
import { IconFileDownload } from '../../frontend/landing/components/learn/numbers/TaskCondition';
import q from '../../frontend/landing/components/learn/numbers/NumberScreen.module.css';
import bank from '../../frontend/landing/components/learn/task-bank/BankScreen.module.css';
import './screen.css';

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

const answerMarkers = {
  empty: { state: 'empty', label: 'Не сохранено' },
  saved: { state: 'saved', label: 'Ответ сохранён' },
};

function Variant({ tasks, version, studio, example, actionsLab, initialIndex }) {
  const storageKey = 'sfc:local:25135392:' + version;
  const empty = () => ({ index: 0, edits: {}, answers: tasks.map(() => ''), result: null });
  const [draft, setDraft] = useState(() => studio ? {...empty(), index:initialIndex, answers:[...example.answers]} : read(storageKey, empty()));
  const [choice, setChoice] = useState([0,0,0]);
  const [sample, setSample] = useState(!actionsLab);
  const [placement, setPlacement] = useState(0);
  const [tableMode,fieldMode,countMode] = choice;
  const [marks, setMarks] = useState(() => studio ? {} : read(storageKey + ':marks', {}));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { index, result, answers } = draft;
  const task = tasks[index];
  const dialog = useRef(null);
  const top = useRef(null);

  const edits = draft.edits || {};
  const count = answers.filter(a => a.trim()).length;
  const markers = answers.map((answer, i) => {
    if (!result) {
      const saved = answer.trim() && !Object.hasOwn(edits, i);
      return saved ? answerMarkers.saved : answerMarkers.empty;
    }
    if (!answer.trim()) return {state:'skipped', label:'Без ответа'};
    const row = result.rows[i];
    if (row.points === row.max) return {state:'correct', label:'Верно'};
    return {state:'incorrect', label:row.points ? 'Частично верно' : 'Неверно'};
  });
  const value = edits[index] ?? answers[index];
  const saved = markers[index].state === 'saved';
  const stepper = useRef(null);
  const previousTop = useRef(null);
  function selectTask(next) {
    previousTop.current = stepper.current?.getBoundingClientRect().top ?? null;
    update({...draft, index:next});
  }
  useLayoutEffect(() => {
    if (previousTop.current === null || !stepper.current) return;
    const delta = stepper.current.getBoundingClientRect().top - previousTop.current;
    previousTop.current = null;
    if (delta) window.scrollBy({top:delta, behavior:'instant'});
  }, [index]);
  function edit(text) {
    const next = { ...edits, [index]: text };
    if (text === answers[index]) delete next[index];
    update({ ...draft, edits: next });
  }
  function save() {
    const next = [...answers];
    next[index] = value;
    const remaining = {...edits};
    delete remaining[index];
    update({...draft, answers: next, edits: remaining});
  }
  function jump(i) {
    update({...draft, index:i});

    requestAnimationFrame(() => top.current?.scrollIntoView({block:'start'}));
  }

  function store(key, value) {
    if (studio) return;
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { setMessage('Не удалось сохранить изменения. Оставьте вкладку открытой.'); }
  }
  function update(next) {
    setDraft(next);
    store(storageKey, next);
  }
  function toggle(key) {
    const next = { ...marks, [key]: !marks[key] };
    setMarks(next);
    store(storageKey + ':marks', next);
  }
  async function finish() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch('/grade', {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({version, answers})});
      if (!response.ok) throw Error();
      const grades = await response.json();
      update({ ...draft, edits: {}, result: grades });
      dialog.current.close();
      setMessage('');
    } catch { setMessage('Проверка не удалась. Попробуйте ещё раз.'); }
    finally { setBusy(false); }
  }

  const body = (item) => <div className={q.condText + ' ' + bank.body} data-number={item.number}
    dangerouslySetInnerHTML={{__html:item.html}} />;
  const counter = <Counter count={count} total={tasks.length}/>;
  const attemptButton = <button type="button" className={'attemptControl placement' + placement}
    onClick={() => dialog.current.showModal()}>{result ? 'Решать заново' : 'Завершить вариант'}</button>;
  const pairedFiles = Number(task.number) === 27;
  const fileLinks = task.files.map((file, i) => <a key={file.url} href={file.url} download={file.name}
    className={q.fileBtn} aria-label={'Скачать ' + file.name} title={file.name}>{pairedFiles ? <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z M14 2.5V8h5.5"
        fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
      <text x="12" y="17.5" textAnchor="middle" fill="currentColor" fontSize="10" fontWeight="700">{i === 0 ? 'А' : 'Б'}</text>
    </svg> : <IconFileDownload/>}</a>);
  const input = <div className={studio ? 'fieldDesign field'+fieldMode : undefined}>
    {studio && countMode===1 && counter}
    <div className={q.qActions + ' inputRow answerControls'}>
      {!pairedFiles && fileLinks.length > 0 && <div className="taskFiles">{fileLinks}</div>}
      <div className="entry">
        <AnswerFields fileLinks={fileLinks} key={index} task={task} value={value} change={edit} save={save} locked={!!result || busy}/>
      </div>
      {!result && <div className="buttons">
        <button className="act" disabled={saved || busy} onClick={save}>{saved ? 'Сохранено' : 'Сохранить'}</button>
        <button disabled={!value || busy} onClick={() => edit('')}>Очистить</button>
      </div>}
    </div>
    {actionsLab && placement===1 && !result && <div className="cardFinish">{attemptButton}</div>}

  </div>;

  const media = <WorkMedia blank={{videoNote:'Видео-разбора этого варианта нет'}}
      title={<WorkTitle accent="2025/2026" wide name="Открытые пробники и реальные варианты" sub="ЕГКР 13.12.25" />}
      doneLabel="Вариант пройден" isDone={!!marks.done} onToggleDone={() => toggle('done')}/>;

  return <section className={'container ' + q.detail + ' variant' + (studio ? ' studio' : '')}>
    {actionsLab && <section className="designBar">
      <header><h1>Завершение и новая попытка</h1></header>
      <div className="actionPicker">
        <div className="presets" role="group" aria-label="Оформление кнопок">
          {['У результата','В конце блока','На одном месте'].map((name,i) =>
            <button key={name} aria-pressed={placement===i} onClick={()=>setPlacement(i)}>{name}</button>)}
        </div>
        <label>Состояние примера <select value={result ? 'done' : 'active'} disabled={busy}
          onChange={e=>{ if (e.target.value === 'done') finish(); else update({...draft,result:null}); }}>
          <option value="active">Решаю</option><option value="done">Вариант сдан</option>
        </select></label>
      </div>
    </section>}
    {studio && !actionsLab && <DesignBar choice={choice} setChoice={setChoice} sample={result ? false : sample} toggleSample={() => {if(result) update({...draft,result:null}); setSample(result ? true : !sample);}}/>}
    {studio ? <details className="mediaPreview"><summary>ЕГКР 13.12.25 · разбор варианта</summary>{media}</details> : media}
    <div ref={top}/>
    {studio && countMode===3 && <div className="countStrip">{counter}<progress aria-label="Сохранено" value={count} max={tasks.length}/></div>}
    <WorkTaskCard task={task} index={index} favored={!!marks[index]} toggleFavorite={() => toggle(index)}
      heading={<>{studio && countMode===0 && counter}<div className={q.qStepper} ref={stepper}><Stepper fitToWidth count={tasks.length} index={index} markers={markers}
        onSelect={selectTask}/></div><span className={q.qDivider} aria-hidden="true"/></>}
      open={false} footer={input}>
      {Number(task.number) >= 20 && Number(task.number) <= 21 &&
        <details key={index}><summary>Условие игры из №19</summary>{body(tasks[18])}</details>}
      {body(task)}
    </WorkTaskCard>
    {actionsLab && !result && placement!==1 &&
      <div className="standaloneAttempt">{attemptButton}</div>}
    {!actionsLab && (!result || !studio || countMode===2) && <div className="attempt">
      {studio ? countMode===2 && counter : <span>Дано ответов {count} из {tasks.length}</span>}
      {!result && attemptButton}</div>}
    {studio && (result || sample) && <Results mode={tableMode} result={result || example.result}
      answers={result ? answers : example.answers} tasks={tasks} jump={jump} sample={!result} restart={() => dialog.current.showModal()}/>}
    {!studio && result && <section className="summary">
      <ResultHeader result={result} restart={() => dialog.current.showModal()}/>
      <table><thead><tr><th>№</th><th>Ваш ответ</th><th>Правильный ответ</th><th>Балл</th></tr></thead>
        <tbody>{result.rows.map((row,i) => <tr key={i}><td><button onClick={() => jump(i)}
          aria-label={'Разобрать задание ' + tasks[i].number}>{tasks[i].number}</button></td>
          <td>{answers[i] || '—'}</td><td>{row.key}</td><td>{row.points} / {row.max}</td></tr>)}</tbody></table>
    </section>}
    <dialog className="attemptDialog" aria-labelledby="confirm-title" aria-describedby="confirm-description"
      ref={dialog} onCancel={e => { if (busy) e.preventDefault(); }}>
      <header>
        {result && <p className="dialogVariant">ЕГКР · 13.12.2025</p>}
        <h2 id="confirm-title" tabIndex={-1} autoFocus>{result ? 'Решать заново?' : 'Завершить вариант'}</h2>
      </header>
      <p id="confirm-description">{result
        ? 'Ответы и результат этой попытки будут удалены. Вариант откроется с первого задания.'
        : 'На проверку отправятся только сохранённые ответы.'}</p>
      {!result && <div className="dialogCount"><span>Сохранено ответов</span>
        <strong>{count}<small> / {tasks.length}</small></strong></div>}
      {message && <p role="alert">{message}</p>}
      <footer>
        <button className="btn btn-sm btn-outline" disabled={busy} onClick={() => dialog.current.close()}>
          {result ? 'Оставить результат' : 'Продолжить решение'}</button>
        <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => {
          if (!result) { finish(); return; }
          update(empty()); setMessage(''); dialog.current.close();
          requestAnimationFrame(() => top.current?.scrollIntoView());
        }}>{result ? 'Начать заново' : busy ? 'Проверяем…' : 'Сдать на проверку'}</button>
      </footer>
    </dialog>
    <p role="status">{message}</p>
  </section>;
}

const root = createRoot(document.getElementById('root'));
async function openPreview() {
  if (location.hash === '#markers') {
    root.render(<MarkerStudy/>);
    return;
  }
  const exam = await fetch('/exam').then(r => r.json());
  const actionMatch = /^#actions(?:\/(\d+))?$/.exec(location.hash);
  const actionsLab = Boolean(actionMatch);
  const studio = actionsLab || location.hash === '#design';
  let example;
  if (studio) {
    const answers = exam.tasks.map((_, i) => ({0:'28',1:'zwxy',3:'11',4:'243',5:'230',6:'600',16:'1032 285423',25:'667 0',26:'58605 128643\n0 0'})[i] || '');
    const result = await fetch('/grade', {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({version:exam.version,answers})}).then(r=>r.json());
    example = {answers,result};
  }
  root.render(<Variant key={String(studio)} {...exam} studio={studio} initialIndex={Math.max(0, exam.tasks.findIndex(t => Number(t.number) === Number(actionMatch?.[1])))} actionsLab={actionsLab} example={example}/>);
}
window.addEventListener('hashchange', () => location.reload());
openPreview()
  .catch(() => root.render(<p>Не удалось открыть вариант.</p>));
