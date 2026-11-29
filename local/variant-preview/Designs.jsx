import { useState } from 'react';
import './designs.css';

export const tables = ['Ведомость', 'Две колонки', 'По результату', 'Карта номеров', 'Строки с раскрытием', 'Только ошибки'];
export const fields = ['В одну строку', 'Подчёркивание', 'Панель ответа', 'Бланк'];
export const counters = ['У переключателя', 'Над полем ответа', 'У кнопки сдачи', 'Над карточкой'];
const sets = [
  [0,0,0], [1,3,2], [2,2,1], [3,1,3], [4,0,2], [5,2,0],
];
export function DesignBar({choice, setChoice, sample, toggleSample}) {
  function pick(slot, option) {
    setChoice(choice.map((value,i) => i === slot ? option : value));
  }
  return <section className="designBar" aria-label="Настройки сравнения">
    <header><h1>Сравнение оформления</h1><a href="/">К варианту ↗</a></header>
    <div className="presets" aria-label="Готовые сочетания">{sets.map((preset,i) =>
      <button key={i} aria-pressed={preset.every((v,j)=>choice[j]===v)}
        onClick={() => setChoice([...preset])}>{tables[i]}</button>)}</div>
    <div className="pickers">{[tables,fields,counters].map((options,slot) =>
      <label key={slot}>{['Таблица','Поле ответа','Счётчик'][slot]}
        <select value={choice[slot]} onChange={e=>pick(slot,Number(e.target.value))}>
          {options.map((name,i)=><option key={name} value={i}>{name}</option>)}
        </select></label>)}
      <button className="sampleToggle" aria-pressed={sample} onClick={toggleSample}>Пример результата {sample ? '✓' : '+'}</button>
    </div>
  </section>;
}

export function Counter({count,total}) {
  return <span className="designCount"><strong>{count}<small> / {total}</small></strong> сохранено</span>;
}

function status(row,answer) {
  if (!answer.trim()) return 'Пропущено';
  if (row.points === row.max) return 'Верно';
  return row.points ? 'Частично' : 'Ошибка';
}

export function ResultHeader({result, sample, restart}) {
  return <header className="resultHeading">
    <h2>{sample ? 'Пример результата' : 'Результат варианта'}</h2>
    <div className="scoreSlot"><strong className="score">{result.secondary}<small> / 100</small></strong></div>
    <div className="primaryScore"><span>Первичный балл <b>{result.primary} из 29</b></span>
      {restart && <button type="button" onClick={restart}>Решать заново</button>}</div>
  </header>;
}

export function Results({mode,result,answers,tasks,jump,restart,sample}) {
  const [selected,setSelected] = useState(0);
  const [onlyIssues,setOnlyIssues] = useState(true);
  const rows = result.rows.map((row,i)=>({...row,i,number:tasks[i].number,answer:answers[i],state:status(row,answers[i])}));
  const states = ['Ошибка','Частично','Пропущено','Верно'];
  function details(r) {
    return <div className="resultDetail">
      <div><small>Ваш ответ</small><b>{r.answer || '—'}</b></div>
      <div><small>Правильный ответ</small><b>{r.key}</b></div>
      <div><small>Балл</small><b>{r.points} / {r.max}</b></div>
      <button onClick={()=>jump(r.i)}>К заданию {r.number} ↑</button>
    </div>;
  }
  function table(list) {
    return <table className="ledger"><thead><tr><th>№</th><th>Ваш ответ</th><th>Эталон</th><th>Балл</th></tr></thead>
      <tbody>{list.map(r=><tr key={r.i} data-state={r.state}><th scope="row"><button onClick={()=>jump(r.i)} aria-label={'Разобрать задание '+r.number}>{r.number}</button></th>
        <td>{r.answer || '—'}</td><td>{r.key}</td><td>{r.points} / {r.max}</td></tr>)}</tbody></table>;
  }
  return <section className={'designResults scheme'+mode}>
    <ResultHeader result={result} sample={sample} restart={sample ? undefined : restart}/>
    {mode===0 && table(rows)}
    {mode===1 && <div className="twoLedgers">{table(rows.slice(0,14))}{table(rows.slice(14))}</div>}
    {mode===2 && states.map(state=>{
      const group=rows.filter(r=>r.state===state);
      return group.length>0 && <details open key={state} className="resultGroup"><summary>{state} <span>{group.length}</span></summary>{table(group)}</details>;
    })}
    {mode===3 && <><div className="numberMap" aria-label="Результаты по номерам">{rows.map(r=>
      <button data-state={r.state} aria-pressed={selected===r.i} aria-label={'Задание '+r.number+', '+r.state}
        key={r.i} onClick={()=>setSelected(r.i)}>{r.number}<small>{r.points}/{r.max}</small></button>)}</div>
      <h3>Задание {rows[selected].number} · {rows[selected].state}</h3>{details(rows[selected])}</>}
    {mode===4 && rows.map(r=><details className="taskFold" key={r.i}><summary><b>Задание {r.number}</b><span>{r.state}</span><strong>{r.points} / {r.max}</strong></summary>{details(r)}</details>)}
    {mode===5 && <><div className="filterTabs">{[true,false].map(filter=><button key={String(filter)} aria-pressed={onlyIssues===filter}
      onClick={()=>setOnlyIssues(filter)}>{filter?'Потери баллов':'Все задания'} · {filter?rows.filter(r=>r.points<r.max).length:rows.length}</button>)}</div>
      {onlyIssues && rows.every(r=>r.points===r.max) ? <p>Все задания решены верно.</p> : table(onlyIssues?rows.filter(r=>r.points<r.max):rows)}</>}
  </section>;
}
