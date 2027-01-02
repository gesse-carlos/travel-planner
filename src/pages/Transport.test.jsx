import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Transport from './Transport.jsx';

afterEach(cleanup);

const state = {
  transports: [{ id: 'flight-1', name: 'Voo para Paris', from: 'Londres', to: 'Paris', routeType: 'Voo', mode: 'Avião', date: '2027-11-26' }],
  localMovements: [{ id: 'local-1', name: 'Hotel → Museu', from: 'Hotel', to: 'Museu', category: 'Hospedagem → atividade', date: '2027-11-26', preferred: true }],
  stays: [],
};

const renderTransport = (providedState = state) => render(<Transport
  state={providedState}
  openForm={vi.fn()}
  removeItem={vi.fn()}
  preferMovement={vi.fn()}
  duplicateMovement={vi.fn()}
  invertMovement={vi.fn()}
  duplicateTransport={vi.fn()}
  invertTransport={vi.fn()}
  planTransfer={vi.fn()}
/>);

it('AC-TRANSPORTE-03 NOVO-RD-02: associa abas e painéis e move foco por Tab, setas, Home e End', async () => {
  const user = userEvent.setup();
  renderTransport();
  const between = screen.getByRole('tab', { name: 'Transportes entre destinos' });
  const local = screen.getByRole('tab', { name: 'Deslocamentos locais' });

  expect(between.getAttribute('aria-controls')).toBe('transport-panel-between');
  expect(local.getAttribute('aria-controls')).toBe('transport-panel-local');
  expect(screen.getByRole('tabpanel', { name: 'Transportes entre destinos' })).toBeTruthy();
  expect(between.tabIndex).toBe(0);
  expect(local.tabIndex).toBe(-1);

  between.focus();
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement).toBe(local);
  expect(local.getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('tabpanel', { name: 'Deslocamentos locais' })).toBeTruthy();
  expect(screen.queryByRole('tabpanel', { name: 'Transportes entre destinos' })).toBeNull();

  await user.keyboard('{Home}');
  expect(document.activeElement).toBe(between);
  expect(between.getAttribute('aria-selected')).toBe('true');
  await user.keyboard('{End}');
  expect(document.activeElement).toBe(local);
  expect(local.getAttribute('aria-selected')).toBe('true');
});

it('AC-TRANSPORTE-03 NOVO-RD-02: ativa a aba correta por clique e mantém uma entrada na ordem de Tab', async () => {
  const user = userEvent.setup();
  renderTransport();
  const between = screen.getByRole('tab', { name: 'Transportes entre destinos' });
  const local = screen.getByRole('tab', { name: 'Deslocamentos locais' });

  await user.click(local);
  expect(local.tabIndex).toBe(0);
  expect(between.tabIndex).toBe(-1);
  expect(screen.getByRole('heading', { name: 'Trajetos locais' })).toBeTruthy();
  await user.click(between);
  expect(screen.getByRole('heading', { name: 'Transportes e rotas' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Trajetos locais' })).toBeNull();
});

it('AC-TRANSPORTE-03 / UX-12: combina filtros, remove um filtro sem perder o outro e limpa a seleção', async () => {
  const user = userEvent.setup();
  const filteredState = {
    ...state,
    transports: [
      { ...state.transports[0], id: 'flight-france', name: 'Voo Londres Paris', country: 'França', city: 'Paris', status: 'Confirmado' },
      { ...state.transports[0], id: 'flight-italy', name: 'Voo Paris Roma', country: 'Itália', city: 'Roma', status: 'A confirmar' },
    ],
  };
  renderTransport(filteredState);

  expect(screen.getByRole('heading', { name: 'Voo Londres Paris' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Voo Paris Roma' })).toBeTruthy();
  await user.selectOptions(screen.getByLabelText('País'), 'França');
  await user.selectOptions(screen.getByLabelText('Status'), 'Confirmado');
  expect(screen.getByRole('heading', { name: 'Voo Londres Paris' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Voo Paris Roma' })).toBeNull();

  await user.selectOptions(screen.getByLabelText('País'), '');
  expect(screen.getByRole('heading', { name: 'Voo Londres Paris' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Voo Paris Roma' })).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
  expect(screen.getByRole('heading', { name: 'Voo Londres Paris' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Voo Paris Roma' })).toBeTruthy();
});
