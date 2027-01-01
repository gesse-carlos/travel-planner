import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Checklist from './Checklist.jsx';
import { createChecklistActions } from '../pages/Checklists.jsx';

afterEach(cleanup);

it('AC-CHECKLIST-01: direciona ações nomeadas para o grupo selecionado', () => {
  const openAdd = vi.fn();
  const updateChecklist = vi.fn();
  const deleteTask = vi.fn();
  const actions = createChecklistActions({ group: 'packingTasks', openAdd, updateChecklist, deleteTask });
  actions.add();
  actions.change('1', true);
  actions.remove('1');
  expect(openAdd).toHaveBeenCalledWith('packingTasks');
  expect(updateChecklist).toHaveBeenCalledWith('packingTasks', '1', { done: true });
  expect(deleteTask).toHaveBeenCalledWith('packingTasks', '1');
});

it('AC-DIALOGO-01: não sobrescreve uma tarefa alterada enquanto é editada', async () => {
  const user = userEvent.setup();
  const onToggle = vi.fn();
  const props = { title: 'Bagagem', description: '', onAdd: vi.fn(), onToggle, onDelete: vi.fn() };
  const { rerender } = render(<Checklist {...props} tasks={[{ id: '1', text: 'Original' }]} />);
  await user.click(screen.getByRole('button', { name: 'Editar tarefa Original' }));
  rerender(<Checklist {...props} tasks={[{ id: '1', text: 'Atualizada' }]} />);
  const dialog = screen.getByRole('dialog', { name: 'Editar tarefa' });
  await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
  expect(within(dialog).getByRole('alert').textContent).toContain('A tarefa mudou');
  expect(onToggle).not.toHaveBeenCalled();
});

it('AC-CHECKLIST-01 UX-08: mantém concluir, editar e remover como ações independentes e nomeadas', async () => {
  const user = userEvent.setup();
  const onToggle = vi.fn();
  const onDelete = vi.fn();
  render(<Checklist
    title="Bagagem"
    description=""
    tasks={[{ id: '1', text: 'Separar casaco', category: 'Bagagem', done: false }]}
    onAdd={vi.fn()}
    onToggle={onToggle}
    onDelete={onDelete}
  />);

  const checkbox = screen.getByRole('checkbox', { name: 'Concluir tarefa Separar casaco' });
  expect(screen.getByRole('button', { name: 'Editar tarefa Separar casaco' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Remover tarefa Separar casaco' })).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Editar tarefa Separar casaco' }));
  expect(onToggle).not.toHaveBeenCalled();
  expect(onDelete).not.toHaveBeenCalled();
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Remover tarefa Separar casaco' }));
  expect(onDelete).toHaveBeenCalledWith('1');
  expect(onToggle).not.toHaveBeenCalled();
  expect(checkbox.checked).toBe(false);
});
