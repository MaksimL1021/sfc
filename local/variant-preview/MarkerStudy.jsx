import { useState } from 'react';
import { Stepper } from '../../frontend/landing/components/learn/numbers/WorkTaskCard';
import './marker-study.css';

const states = {
  empty: 'Не сохранено', saved: 'Сохранено',
};
const designs = [
  ['contour', 'Контур и заливка', 'Сохранённый ответ заполняет засечку. Пустой контур — ответа в зачёте пока нет.'],
  ['checks', 'Галочка у номера', 'Галочка под номером появляется после сохранения ответа.'],
  ['paper', 'Бланк с пометками', 'Пустое место обозначено чертой. После сохранения на ней появляется штрих.'],
];
const initial = Array.from({length:27}, (_,i) => {
  const saved = [0,1,3,5,6,9,10,14,17,19,23].includes(i) ? String(10+i) : '';
  return {saved,text:saved};
});
function stateOf({saved}) {
  return saved.trim() ? 'saved' : 'empty';
}

export function MarkerStudy() {
  const [index, setIndex] = useState(3);
  const [answers,setAnswers] = useState(initial);
  const value = answers[index];
  const markers = answers.map(answer => {
    const state = stateOf(answer);
    return {state,label:states[state]};
  });
  function update(answer) {
    setAnswers(previous => previous.map((item,i) => i===index ? answer : item));
  }
  function save(event) {
    event.preventDefault();
    update({saved:value.text,text:value.text});
  }
  return <div className="container markerStudy">
    <header><h1>Отметки на переключателе</h1><p>Одно задание и одни ответы на трёх шкалах. Выберите номер, чтобы сравнить его отметку.</p></header>
    <form onSubmit={save}>
      <label htmlFor="study-answer">Ответ на №{index+1}</label>
      <input id="study-answer" maxLength={40} value={value.text} onChange={e=>update({...value,text:e.target.value})}/>
      <button disabled={value.text===value.saved}>Сохранить</button>
      <output aria-live="polite">{states[stateOf(value)]}</output>
    </form>
    {designs.map(([style,name,description])=><section className={'markerCard '+style} key={style}>
      <h2>{name}</h2><p>{description}</p>
      <Stepper index={index} count={27} onSelect={setIndex} markers={markers}/>
      <div className="markerKey">{Object.entries(states).map(([state,label])=>
        <span key={state}><i aria-hidden="true" data-symbol={state}/>{label}</span>)}</div>
    </section>)}
  </div>;
}
