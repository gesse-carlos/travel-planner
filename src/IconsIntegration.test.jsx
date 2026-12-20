import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

const client = vi.hoisted(() => ({ auth: { getSession: vi.fn(), onAuthStateChange: vi.fn() }, from: vi.fn(), channel: vi.fn(), removeChannel: vi.fn(), rpc: vi.fn() }));
vi.mock('./lib/supabase.js', () => ({ supabase: client, cloudConfigured: true }));
const session = { user: { id: 'me', email: 'me@example.test' } };
const trip = { id: 'trip', name: 'Praia', owner_id: 'me', version: 1, state: { trip: { name: 'Praia', icon: 'plane' }, comments: [{ id: 'c', text: 'Olá', authorId: 'other', createdAt: '2027-01-01' }] } };

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  client.auth.getSession.mockResolvedValue({ data: { session }, error: null });
  client.auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  client.from.mockImplementation((table) => {
    if (table === 'user_profiles') return {
      select: vi.fn().mockResolvedValue({ data: [{ user_id: 'me', icon: 'heart' }, { user_id: 'other', icon: 'pin' }], error: null }),
      upsert: vi.fn().mockResolvedValue({ error: null }),
    };
    const query = { select: vi.fn(() => query), order: vi.fn(() => table === 'trips' ? Promise.resolve({ data: [trip], error: null }) : query), eq: vi.fn(() => query), range: vi.fn().mockResolvedValue({ data: [], error: null }) };
    return query;
  });
  client.channel.mockImplementation(() => { const channel = { on: vi.fn(() => channel), subscribe: vi.fn(() => channel) }; return channel; });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('AC-ICONES-01: carrega ícones da conta e de participantes nas notas e grava a escolha na conta', async () => {
  const user = userEvent.setup();
  render(<App />);
  const button = await screen.findByRole('button', { name: 'Alterar ícone do perfil' });
  await waitFor(() => expect(button.closest('.profile').querySelector('.profile-avatar svg')).toBeTruthy());
  expect(screen.getByText('Olá').closest('.comment-row').querySelector('.profile-avatar svg')).toBeTruthy();
  await user.click(button);
  const dialog = screen.getByRole('dialog', { name: 'Ícone do perfil' });
  expect(within(dialog).getByRole('radio', { name: 'Coração' }).checked).toBe(true);
  await user.click(within(dialog).getByRole('radio', { name: 'Calendário' }));
  await user.click(within(dialog).getByRole('button', { name: 'Salvar ícone' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Ícone do perfil' })).toBeNull());
  const upsert = client.from.mock.results.map((result) => result.value.upsert).find((mock) => mock?.mock.calls.length);
  expect(upsert).toHaveBeenCalledWith({ user_id: 'me', icon: 'calendar' });
});

it('AC-ICONES-02: mostra ícone compartilhado na seleção e persiste edição no salvamento versionado', async () => {
  const user = userEvent.setup();
  client.rpc.mockImplementation(async (_name, args) => ({ data: { version: 2, conflict: false, state: args.p_state }, error: null }));
  render(<App />);
  const switcher = await screen.findByRole('button', { name: 'Gerenciar viagens. Atual: Praia' });
  expect(switcher.querySelector('.trip-avatar svg')).toBeTruthy();
  await user.click(switcher);
  expect(within(screen.getByRole('dialog', { name: 'Minhas viagens' })).getByText('Praia').closest('article').querySelector('.trip-avatar svg')).toBeTruthy();
  await user.click(within(screen.getByRole('dialog', { name: 'Minhas viagens' })).getAllByRole('button', { name: 'Fechar' }).pop());
  await user.click(screen.getByRole('button', { name: 'Editar viagem' }));
  await user.click(screen.getByRole('radio', { name: 'Trem' }));
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  await waitFor(() => expect(client.rpc).toHaveBeenCalledWith('save_shared_trip', expect.objectContaining({ p_state: expect.objectContaining({ trip: expect.objectContaining({ icon: 'train' }) }) })), { timeout: 3000 });
});
