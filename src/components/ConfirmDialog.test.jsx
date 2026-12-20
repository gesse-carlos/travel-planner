import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmProvider, useConfirm } from './ConfirmDialog.jsx';

afterEach(cleanup);

function Example({ onResult }) {
  const confirm = useConfirm();
  return <button onClick={async () => onResult(await confirm({ title: 'Confirmação', message: 'Ação irreversível' }))}>Abrir</button>;
}

it('AC-DIALOGO-01: mantém foco no diálogo, cancela por Escape e devolve foco', async () => {
  const user = userEvent.setup();
  const onResult = vi.fn();
  render(<ConfirmProvider><Example onResult={onResult} /></ConfirmProvider>);
  const open = screen.getByRole('button', { name: 'Abrir' });
  await user.click(open);
  const dialog = screen.getByRole('dialog', { name: 'Confirmação' });
  expect(dialog.getAttribute('aria-describedby')).toBe('confirm-message');
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Cancelar' }));
  await user.tab();
  await user.tab();
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Fechar' }));
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Confirmar' }));
  await user.keyboard('{Escape}');
  expect(onResult).toHaveBeenCalledWith(false);
  expect(document.activeElement).toBe(open);
  await user.click(open);
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar' }));
  expect(onResult).toHaveBeenLastCalledWith(true);
});
