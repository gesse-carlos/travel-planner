import React from 'react';
import Checklist from '../components/Checklist.jsx';

export const checklistChange = (change) => typeof change === 'boolean' ? { done: change } : change;

export const createChecklistActions = ({ group, openAdd, updateChecklist, deleteTask }) => ({
  add: () => openAdd(group),
  change: (id, change) => updateChecklist(group, id, checklistChange(change)),
  remove: (id) => deleteTask(group, id),
});

const renderChecklist = ({ title, description, tasks, actions }) => <Checklist
  title={title}
  description={description}
  tasks={tasks}
  onAdd={actions.add}
  onToggle={actions.change}
  onDelete={actions.remove}
/>;

export const renderChecklists = ({ state, addTask, updateChecklist, deleteTask }) => {
  const prep = createChecklistActions({ group: 'prepTasks', openAdd: addTask, updateChecklist, deleteTask });
  const packing = createChecklistActions({ group: 'packingTasks', openAdd: addTask, updateChecklist, deleteTask });
  return <div className="checklist-grid">
    {renderChecklist({ title: 'Pré-viagem', description: 'Tarefas para preparar a viagem.', tasks: state.prepTasks, actions: prep })}
    {renderChecklist({ title: 'Bagagem', description: 'Itens para conferir antes de sair.', tasks: state.packingTasks, actions: packing })}
  </div>;
};
