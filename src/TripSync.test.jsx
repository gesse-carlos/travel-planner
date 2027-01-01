import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from './App.jsx';
import { downloadJson } from './trip/storage/downloadJson.js';
import { readPendingSync, writePendingSync } from './trip/storage/pendingSyncStorage.js';
import { pendingSyncKey } from './trip/storage/storageKeys.js';

const client = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), onAuthStateChange: vi.fn() },
  channel: vi.fn(), removeChannel: vi.fn(), from: vi.fn(), rpc: vi.fn(),
}));
vi.mock('./lib/supabase.js', () => ({ cloudConfigured: true, supabase: client }));
vi.mock('./trip/storage/downloadJson.js', () => ({ downloadJson: vi.fn() }));

const session = { user: { id: 'ana', email: 'ana@example.test' } };
const trip = {
  id: 'alpha', name: 'Alpha', owner_id: 'ana', version: 1,
  state: { trip: { name: 'Alpha' }, activities: [{ id: 'a', name: 'Museu' }] },
};
const pending = () => readPendingSync('ana', 'alpha');
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
const tick = async (ms = 500) => act(async () => vi.advanceTimersByTimeAsync(ms));
const save = vi.fn();
let emit;
let changeSession;

beforeEach(() => {
  window.history.replaceState({}, '', '/lugares');
  localStorage.clear();
  vi.useFakeTimers();
  client.auth.getSession.mockResolvedValue({ data: { session } });
  client.auth.onAuthStateChange.mockImplementation((callback) => {
    changeSession = callback;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  client.from.mockImplementation((table) => {
    const query = {
      select: () => table === 'user_profiles' ? Promise.resolve({ data: [] }) : query,
      order: () => table === 'trips' ? Promise.resolve({ data: [trip] }) : query,
      eq: () => query, range: async () => ({ data: [] }),
    };
    return query;
  });
  client.channel.mockImplementation(() => {
    const channel = {
      on: (type, filter, callback) => {
        emit = (version, state = trip.state) => act(() => callback({ new: { ...trip, version, state } }));
        return channel;
      },
      subscribe: () => channel,
    };
    return channel;
  });
  save.mockReset().mockImplementation(async ({ p_expected_version, p_state }) => ({
    data: { ...trip, version: p_expected_version + 1, state: p_state, conflict: false },
  }));
  client.rpc.mockImplementation((name, args) => name === 'save_shared_trip' ? save(args) : Promise.resolve({ data: [] }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function open() {
  await act(async () => { render(<React.StrictMode><App /></React.StrictMode>); });
  expect(screen.getByRole('heading', { name: 'Museu' })).toBeTruthy();
}

it('AC-CLOUD-02 R03: o conflito restaurado retém o rascunho até a confirmação da versão remota mais recente', async () => {
  const draft = { ...trip.state, trip: { name: 'Pendente' } };
  writePendingSync('ana', 'alpha', { state: draft, baseVersion: 0 });
  await open();
  emit(2);
  expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Pendente' })).toBeTruthy();
  expect(pending()).toMatchObject({ state: draft, baseVersion: 0 });
  expect(screen.queryByText('Salvo na viagem compartilhada')).toBeNull();

  click('Recarregar versão compartilhada');
  emit(3, { ...trip.state, trip: { name: 'Atual' } });
  await act(async () => click('Recarregar'));
  expect(screen.getByText(/Revise o conflito/)).toBeTruthy();
  expect(pending().state).toEqual(draft);
  expect(screen.getByText(/versão compartilhada 3/)).toBeTruthy();

  click('Recarregar versão compartilhada');
  await act(async () => click('Recarregar'));
  expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Atual' })).toBeTruthy();
  expect(pending()).toBeNull();
  await tick();
  expect(save).not.toHaveBeenCalled();
});

it('AC-CLOUD-02 R14: o arquivo e a cópia persistida incluem a edição feita após o conflito', async () => {
  await open();
  click('Adicionar aos favoritos');
  emit(2);
  click('Remover dos favoritos');
  emit(3);
  click('Baixar minha cópia');
  const [text, filename] = downloadJson.mock.calls[0];
  expect(filename).toBe('copia-local-viagem.json');
  expect(JSON.parse(text).activities[0].favorite).toBe(false);
  expect(JSON.parse(text)).toEqual(pending().state);
  expect(pending()).toMatchObject({ baseVersion: 1, revision: 2 });
  await tick(1500);
  expect(save).not.toHaveBeenCalled();
});

it('AC-CLOUD-02 AC-CLOUD-04 R04: o eco antes da resposta agenda a próxima revisão sem sobrepor envios', async () => {
  let finish;
  save.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await open();
  click('Adicionar aos favoritos');
  expect(pending()).toMatchObject({ revision: 1, baseVersion: 1, writeId: expect.any(String) });
  expect(screen.getByText('Pendente — salvo neste dispositivo')).toBeTruthy();
  expect(screen.queryByText('Salvo na viagem compartilhada')).toBeNull();
  await tick(499);
  expect(save).not.toHaveBeenCalled();
  await tick(1);
  const { p_state: first } = save.mock.calls[0][0];
  expect(first.activities[0].favorite).toBe(true);
  click('Remover dos favoritos');
  emit(2, first);
  emit(2, first);
  expect(pending()).toMatchObject({ revision: 2, baseVersion: 2 });
  await tick(1000);
  expect(save).toHaveBeenCalledTimes(1);
  await act(async () => finish({ data: { ...trip, version: 2, state: first, conflict: false } }));
  expect(pending().state.activities[0].favorite).toBe(false);
  await tick();
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[1][0]).toMatchObject({
    p_trip_id: 'alpha', p_expected_version: 2, p_state: { activities: [{ favorite: false }] },
  });
  expect(pending()).toBeNull();
  expect(screen.getByText('Sincronizado com a viagem compartilhada')).toBeTruthy();
});

it('AC-CLOUD-04: falha deixa a pendência recuperável até a nova tentativa explícita', async () => {
  save.mockRejectedValueOnce(new Error('Sem rede'));
  await open();
  click('Adicionar aos favoritos');
  await tick();
  expect(screen.getByText(/Sem rede/)).toBeTruthy();
  expect(pending().state.activities[0].favorite).toBe(true);
  await tick(1000);
  expect(save).toHaveBeenCalledTimes(1);
  click('Tentar sincronizar novamente');
  await tick();
  expect(save).toHaveBeenCalledTimes(2);
  expect(pending()).toBeNull();
  expect(screen.queryByText(/Sem rede/)).toBeNull();
});

it('AC-CLOUD-02: uma resposta atrasada não apaga a cópia escrita em outra aba da mesma viagem', async () => {
  let finish;
  save.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await open();
  click('Adicionar aos favoritos');
  await tick();
  const other = { ...pending(), writeId: 'outra-aba', state: trip.state };
  writePendingSync('ana', 'alpha', other);
  await act(async () => finish({ data: { version: 2, conflict: false } }));
  expect(pending()).toEqual(other);
  expect(screen.getByText(/A cópia pendente mudou em outra aba/)).toBeTruthy();
});

it('AC-CLOUD-02: uma troca de conta invalida a assinatura e a resposta da gravação anterior', async () => {
  let finish;
  save.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await open();
  click('Adicionar aos favoritos');
  await tick();
  const oldEmit = emit;
  const ownCopy = pending();
  await act(async () => changeSession('SIGNED_IN', { user: { id: 'bia', email: 'bia@example.test' } }));
  oldEmit(2, ownCopy.state);
  await act(async () => finish({ data: { version: 2, conflict: false } }));
  expect(screen.getByRole('button', { name: 'Adicionar aos favoritos' })).toBeTruthy();
  expect(pending()).toEqual(ownCopy);
  expect(readPendingSync('bia', 'alpha')).toBeNull();
});

it('AC-CLOUD-04: sem espaço no navegador, oferece download e adia o envio até persistir a cópia', async () => {
  await open();
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Sem espaço'); });
  click('Adicionar aos favoritos');
  await tick();
  expect(screen.getByText(/Sem espaço/)).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  click('Baixar minha cópia');
  expect(JSON.parse(downloadJson.mock.calls[0][0]).activities[0].favorite).toBe(true);
  storage.mockRestore();
  click('Tentar sincronizar novamente');
  expect(pending().state.activities[0].favorite).toBe(true);
  await tick();
  expect(save).toHaveBeenCalledTimes(1);
  expect(pending()).toBeNull();
});

it('AC-CLOUD-02: restaurar uma cópia compatível retoma o envio na revisão pendente', async () => {
  writePendingSync('ana', 'alpha', {
    state: { ...trip.state, trip: { name: 'Rascunho' } }, baseVersion: 1, revision: 7, writeId: 'rascunho',
  });
  await open();
  expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Rascunho' })).toBeTruthy();
  await tick();
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0][0]).toMatchObject({ p_expected_version: 1, p_state: { trip: { name: 'Rascunho' } } });
  expect(pending()).toBeNull();
});

it('AC-CLOUD-02 D02: bloqueia pendência inválida, preserva o bruto e não chama RPC', async () => {
  const raw = JSON.stringify({
    userId: 'ana', tripId: 'alpha', baseVersion: 1, revision: 7,
    state: { ...trip.state, activities: { corrompida: true } },
  });
  localStorage.setItem(pendingSyncKey('ana', 'alpha'), raw);
  await act(async () => { render(<React.StrictMode><App /></React.StrictMode>); });
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(screen.getByRole('heading', { name: 'Não foi possível abrir a viagem compartilhada' })).toBeTruthy();
  await act(async () => click('Baixar conteúdo original'));
  expect(downloadJson).toHaveBeenCalledWith(raw, 'viagem-compartilhada-original.json');
  await tick();
  expect(save).not.toHaveBeenCalled();
  expect(localStorage.getItem(pendingSyncKey('ana', 'alpha'))).toBe(raw);
});

it('AC-CLOUD-02 D05: encaminha registro remoto inválido à recuperação antes de renderizar', async () => {
  const invalidTrip = {
    ...trip,
    state: { ...trip.state, activities: [{ id: 'bad', name: { objeto: true } }] },
  };
  client.from.mockImplementation((table) => {
    const query = {
      select: () => table === 'user_profiles' ? Promise.resolve({ data: [] }) : query,
      order: () => table === 'trips' ? Promise.resolve({ data: [invalidTrip] }) : query,
      eq: () => query, range: async () => ({ data: [] }),
    };
    return query;
  });
  await act(async () => { render(<React.StrictMode><App /></React.StrictMode>); });
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(screen.getByRole('heading', { name: 'Não foi possível abrir a viagem compartilhada' })).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
});
