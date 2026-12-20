import React from 'react';
import Checklist from '../components/Checklist.jsx';

export const renderChecklists = ({ state, addTask, updateChecklist, deleteTask }) => <div className="checklist-grid">
    <Checklist title="Pré-viagem" description="Tarefas para preparar a viagem." tasks={state.prepTasks} onAdd={() => addTask('prepTasks')} onToggle={(id, change) => updateChecklist('prepTasks', id, typeof change === 'boolean' ? { done: change } : change)} onDelete={(id) => deleteTask('prepTasks', id)} />
    <Checklist title="Bagagem" description="Itens para conferir antes de sair." tasks={state.packingTasks} onAdd={() => addTask('packingTasks')} onToggle={(id, change) => updateChecklist('packingTasks', id, typeof change === 'boolean' ? { done: change } : change)} onDelete={(id) => deleteTask('packingTasks', id)} />
  </div>;
