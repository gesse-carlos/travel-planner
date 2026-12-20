import React from 'react';
import Icon from './Icon.jsx';

function Checklist({ title, description, tasks, onAdd, onToggle, onDelete }) {
  const complete = tasks.filter((task) => task.done).length;
  return <section className="panel checklist-panel"><div className="section-top"><div><p className="eyebrow">LISTA DE CONFERÊNCIA</p><h2>{title}</h2><p className="muted">{description}</p></div><button className="button secondary" onClick={onAdd}><Icon name="plus" /> Adicionar</button></div><div className="progress-line"><span style={{ width: `${tasks.length ? complete / tasks.length * 100 : 0}%` }} /></div><p className="progress-caption">{complete} de {tasks.length} concluídas</p><div className="task-list">{tasks.map((task) => <label className={`task-row ${task.done ? 'task-done' : ''}`} key={task.id}><input type="checkbox" checked={task.done} onChange={(event) => onToggle(task.id, event.target.checked)} /><span className="task-text">{task.text}<small>{task.category}</small></span><button type="button" className="icon-btn" aria-label={`Editar tarefa ${task.text}`} onClick={(event) => { event.preventDefault(); const text = window.prompt('Editar tarefa', task.text); if (text?.trim()) onToggle(task.id, { text: text.trim() }); }}><Icon name="edit" size={14} /></button><button type="button" className="icon-btn danger-text" aria-label={`Remover tarefa ${task.text}`} onClick={(event) => { event.preventDefault(); onDelete(task.id); }}><Icon name="trash" size={15} /></button></label>)}</div></section>;
}

export default Checklist;
