import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Checklist from './Checklist.jsx';

afterEach(cleanup);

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
