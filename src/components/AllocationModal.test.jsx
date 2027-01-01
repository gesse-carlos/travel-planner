import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import AllocationModal from './AllocationModal.jsx';

afterEach(() => cleanup());

it('AC-CRONO-02 AC-CRONO-07 AC-DIALOGO-01 / UX-07: mantém falha de distribuição no diálogo ativo sem submeter novamente', async () => {
  const onApply = vi.fn().mockRejectedValue(new Error('Distribuição inválida'));
  const allocation = { stopId: 'new-stop', mode: 'transfer', amount: 1 };
  const stops = [
    { id: 'new-stop', name: 'Porto', type: 'destination', days: 1, startDate: '2027-05-01', endDate: '2027-05-01' },
    { id: 'donor', name: 'Lisboa', type: 'destination', days: 2, startDate: '2027-05-02', endDate: '2027-05-03' },
  ];

  render(<AllocationModal allocation={allocation} stops={stops} desiredEnd="2027-05-01" onClose={vi.fn()} onApply={onApply} />);
  const dialog = screen.getByRole('dialog');
  fireEvent.change(within(dialog).getByLabelText('Dias a retirar de Lisboa'), { target: { value: '1' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmar realocação' }));

  expect(onApply).toHaveBeenCalledOnce();
  expect((await within(dialog).findByRole('alert')).textContent).toBe('Distribuição inválida');
  await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Confirmar realocação' }).disabled).toBe(false));
  expect(within(dialog).getByLabelText('Dias a retirar de Lisboa').value).toBe('1');
});
