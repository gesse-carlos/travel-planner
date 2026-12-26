import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { activeTripKey, LEGACY_ACTIVE_TRIP_KEY, LEGACY_PENDING_SYNC_KEY, LOCAL_TRIP_KEY, pendingSyncKey } from './trip/storage/storageKeys.js';

const supabaseMock = vi.hoisted(() => ({
  auth: { onAuthStateChange: vi.fn(), getSession: vi.fn(), signOut: vi.fn() },
  from: vi.fn(),
  channel: vi.fn(),
  removeChannel: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock('./lib/supabase.js', () => ({
  cloudConfigured: true,
  supabase: supabaseMock,
}));

const ACTIVE_TRIP_KEY = activeTripKey('user-1');
const session = { user: { id: 'user-1', email: 'owner@example.test' } };
const trips = [
  {
    id: 'trip-alpha',
    name: 'Alpha',
    owner_id: 'user-1',
    version: 1,
    updated_at: '2027-01-02T00:00:00Z',
    state: { trip: { name: 'Alpha' }, activities: [{ id: 'alpha-item', name: 'Lugar Alpha' }] },
  },
  {
    id: 'trip-beta',
    name: 'Beta',
    owner_id: 'user-1',
    version: 1,
    updated_at: '2027-01-01T00:00:00Z',
    state: { trip: { name: 'Beta' }, activities: [{ id: 'beta-item', name: 'Lugar Beta' }] },
  },
];

const createStorage = () => {
  const values = new Map();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(String(key)) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(String(key)),
    setItem: (key, value) => values.set(String(key), String(value)),
  };
};

const openTripManager = async (user) => {
  await user.click(await screen.findByRole('button', { name: /Gerenciar viagens/ }));
  return screen.getByRole('dialog', { name: 'Minhas viagens' });
};

describe('gestão de várias viagens', () => {
  beforeEach(() => {
    const storage = createStorage();
    storage.setItem(ACTIVE_TRIP_KEY, 'trip-alpha');
    Object.defineProperty(window, 'localStorage', { configurable: true, value: storage });
    vi.stubGlobal('localStorage', storage);
    window.history.replaceState({}, '', '/');
    vi.clearAllMocks();

    supabaseMock.rpc.mockReset().mockResolvedValue({ data: [], error: null });
    supabaseMock.auth.signOut.mockReset().mockResolvedValue({ error: null });
    supabaseMock.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
    supabaseMock.auth.getSession.mockResolvedValue({ data: { session }, error: null });
    supabaseMock.from.mockImplementation(() => {
      const query = {
        select: vi.fn(() => query),
        order: vi.fn(async () => ({ data: trips, error: null })),
      };
      return query;
    });
    supabaseMock.channel.mockImplementation(() => {
      const channel = {
        on: vi.fn(() => channel),
        subscribe: vi.fn(() => channel),
      };
      return channel;
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('AC-VIAJANTES-01, AC-NAV-01: visão geral e orçamento compartilham uma consulta de participantes', async () => {
    const user = userEvent.setup();
    supabaseMock.rpc.mockResolvedValue({ data: [{ user_id: 'user-1', display_name: 'Ana' }], error: null });
    render(<App />);
    await screen.findByRole('button', { name: '1 viajante' });
    await user.click(screen.getByRole('button', { name: 'Orçamento' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar custo' }));
    expect(screen.getByRole('option', { name: 'Ana' })).toBeTruthy();
    const queries = supabaseMock.rpc.mock.calls.filter(([name]) => name === 'get_trip_participants');
    expect(queries).toHaveLength(1);
  });

  const openActivity = async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/lugares');
    let send;
    supabaseMock.channel.mockImplementation(() => {
      const channel = {
        on: (_event, _filter, callback) => { send = callback; return channel; },
        subscribe: () => channel,
      };
      return channel;
    });
    supabaseMock.rpc.mockImplementation(async (name) =>
      ({ data: name === 'save_shared_trip' ? { version: 4, conflict: false } : [] }));
    const activity = { ...trips[0].state.activities[0], city: 'Roma', notes: 'Original' };
    const receive = (version, activities) => act(() => {
      send({ new: { ...trips[0], version, state: { ...trips[0].state, activities } } });
    });
    render(<App />);
    await screen.findByRole('heading', { name: 'Lugar Alpha' });
    receive(2, [activity]);
    await user.click(screen.getByRole('button', { name: 'Editar Lugar Alpha' }));
    const editor = within(screen.getByRole('dialog'));
    const input = editor.getByLabelText(/Nome/);
    await user.type(input, ' editado');
    return { activity, receive, editor, input, save: () => user.click(editor.getByText('Salvar alterações')) };
  };

  it('AC-CLOUD-05: editar o nome mantém a nota recebida pelo Realtime com o formulário aberto', async () => {
    const { activity, receive, save } = await openActivity();
    receive(3, [{ ...activity, notes: 'Outra pessoa' }]);
    await save();
    await waitFor(() => expect(supabaseMock.rpc).toHaveBeenCalledWith('save_shared_trip', expect.objectContaining({
      p_expected_version: 3,
      p_state: expect.objectContaining({
        activities: [{ ...activity, name: 'Lugar Alpha editado', notes: 'Outra pessoa' }],
      }),
    })), { timeout: 2500 });
  });

  it('AC-CLOUD-05: conserva o texto e pede revisão se outra pessoa alterar ou excluir o mesmo registro', async () => {
    const { activity, receive, editor, input, save } = await openActivity();
    receive(3, [{ ...activity, name: 'Alteração remota' }]);
    await save();
    expect(editor.getByText(/mesmo campo/)).toBeTruthy();
    expect(input.value).toBe('Lugar Alpha editado');
    receive(4, []);
    await save();
    expect(editor.getByText(/registro foi removido/)).toBeTruthy();
    expect(input.value).toBe('Lugar Alpha editado');
    expect(supabaseMock.rpc.mock.calls.some(([name]) => name === 'save_shared_trip')).toBe(false);
  });

  const local = JSON.stringify({ trip: { name: 'Local' } });
  const otherSession = { user: { id: 'user-2', email: 'member@example.test' } };
  const authEvent = (event, next) => act(() => supabaseMock.auth.onAuthStateChange.mock.calls[0][0](event, next));
  const logout = async (user) => {
    await user.click(await screen.findByRole('button', { name: 'Sair da conta' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sair' }));
  };
  const comment = async (user, text) => {
    await user.type(screen.getByLabelText('Escrever comentário'), text);
    await user.click(screen.getByRole('button', { name: 'Adicionar nota' }));
  };

  it('AC-CLOUD-01 AC-CLOUD-03 R01: saída externa preserva o local e encerra os diálogos e edições da sessão', async () => {
    const user = userEvent.setup();
    localStorage.setItem(LOCAL_TRIP_KEY, local);
    render(<App />);
    await screen.findByRole('heading', { name: 'Alpha' });
    await comment(user, 'Privado');
    await openTripManager(user);
    authEvent('SIGNED_OUT', null);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(LOCAL_TRIP_KEY)).toBe(local);
    await user.click(screen.getByRole('button', { name: /Continuar sem conta/ }));
    expect(screen.getByRole('heading', { name: 'Local' })).toBeTruthy();
    expect(screen.queryByText('Privado')).toBeNull();
    expect(JSON.parse(localStorage.getItem(pendingSyncKey('user-1', 'trip-alpha'))).state.comments[0].text).toBe('Privado');
    expect(supabaseMock.rpc.mock.calls.some(([name]) => name === 'save_shared_trip')).toBe(false);
  });

  it('AC-CLOUD-03 R01: SIGNED_OUT prevalece sobre consultas e eventos iniciais atrasados', async () => {
    const initial = Promise.withResolvers();
    supabaseMock.auth.getSession.mockReturnValueOnce(initial.promise);
    render(<App />);
    authEvent('SIGNED_OUT', null);
    authEvent('INITIAL_SESSION', session);
    await act(async () => initial.resolve({ data: { session } }));
    expect(screen.getByRole('heading', { name: 'Entre na sua conta' })).toBeTruthy();
    expect(localStorage.getItem(LOCAL_TRIP_KEY)).toBeNull();
    expect(supabaseMock.from).not.toHaveBeenCalled();
  });

  it('AC-CLOUD-03 R02: aguarda a saída e, em erro, envia apenas o documento e a versão da viagem aberta', async () => {
    const user = userEvent.setup();
    const exit = Promise.withResolvers();
    supabaseMock.auth.signOut.mockReturnValueOnce(exit.promise);
    supabaseMock.rpc.mockImplementation(async (name) => ({ data: name === 'save_shared_trip' ? { version: 2, conflict: false } : [] }));
    localStorage.setItem(LOCAL_TRIP_KEY, local);
    render(<App />);
    await logout(user);
    expect(screen.queryByLabelText('Escrever comentário')).toBeNull();
    await act(async () => exit.resolve({ error: new Error('Erro ao sair') }));
    expect(await screen.findByText('Erro ao sair')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Alpha' })).toBeTruthy();
    await comment(user, 'Nota');
    await waitFor(() => expect(supabaseMock.rpc).toHaveBeenCalledWith('save_shared_trip', expect.objectContaining({
      p_trip_id: 'trip-alpha',
      p_expected_version: 1,
      p_state: expect.objectContaining({
        trip: expect.objectContaining({ name: 'Alpha' }),
        comments: [expect.objectContaining({ text: 'Nota', authorId: 'user-1' })],
      }),
    })), { timeout: 2000 });
    expect(localStorage.getItem(LOCAL_TRIP_KEY)).toBe(local);
  });

  it('AC-CLOUD-03 R02: saída rejeitada mantém a edição e nova tentativa bem-sucedida encerra a sessão', async () => {
    const user = userEvent.setup();
    supabaseMock.auth.signOut.mockRejectedValueOnce(new Error('Sem conexão'));
    localStorage.setItem(LOCAL_TRIP_KEY, local);
    render(<App />);
    await logout(user);
    expect(await screen.findByText('Sem conexão')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Alpha' })).toBeTruthy();
    await logout(user);
    expect(await screen.findByRole('heading', { name: 'Entre na sua conta' })).toBeTruthy();
    expect(localStorage.getItem(LOCAL_TRIP_KEY)).toBe(local);
    authEvent('SIGNED_IN', session);
    expect(await screen.findByRole('heading', { name: 'Alpha' })).toBeTruthy();
    expect(localStorage.getItem(LOCAL_TRIP_KEY)).toBe(local);
  });

  it('AC-CLOUD-03 R02: uma saída anterior confirmada com atraso não encerra a sessão seguinte', async () => {
    const exit = Promise.withResolvers();
    supabaseMock.auth.signOut.mockReturnValueOnce(exit.promise);
    localStorage.setItem(activeTripKey('user-2'), 'trip-beta');
    render(<App />);
    await logout(userEvent.setup());
    authEvent('SIGNED_IN', otherSession);
    await screen.findByRole('heading', { name: 'Beta' });
    await act(async () => exit.resolve({ error: null }));
    expect(screen.getByRole('heading', { name: 'Beta' })).toBeTruthy();
    expect(localStorage.getItem(ACTIVE_TRIP_KEY)).toBe('trip-alpha');
    expect(localStorage.getItem(activeTripKey('user-2'))).toBe('trip-beta');
  });

  it('AC-GESTAO-02 R05: uma confirmação de Alpha não remove pendências de Beta nem de outra conta', async () => {
    const user = userEvent.setup();
    const beta = pendingSyncKey('user-1', 'trip-beta');
    const otherAlpha = pendingSyncKey('user-2', 'trip-alpha');
    const backup = (userId, tripId) => JSON.stringify({ userId, tripId, baseVersion: 1, state: { trip: { name: 'Pendente' } } });
    localStorage.setItem(beta, backup('user-1', 'trip-beta'));
    localStorage.setItem(otherAlpha, backup('user-2', 'trip-alpha'));
    supabaseMock.rpc.mockImplementation(async (name) => ({ data: name === 'save_shared_trip' ? { version: 3, conflict: false } : [] }));
    render(<App />);
    await screen.findByRole('heading', { name: 'Alpha' });
    const update = supabaseMock.channel.mock.results[0].value.on.mock.calls[0][2];
    act(() => update({ new: { ...trips[0], version: 2 } }));
    await comment(user, 'Nota');
    const alpha = pendingSyncKey('user-1', 'trip-alpha');
    expect(JSON.parse(localStorage.getItem(alpha))).toMatchObject({ userId: 'user-1', tripId: 'trip-alpha', baseVersion: 2 });
    await waitFor(() => expect(localStorage.getItem(alpha)).toBeNull(), { timeout: 2000 });
    expect(localStorage.getItem(beta)).toBe(backup('user-1', 'trip-beta'));
    expect(localStorage.getItem(otherAlpha)).toBe(backup('user-2', 'trip-alpha'));
  });

  it('AC-GESTAO-02 R05: troca de conta na mesma viagem invalida a RPC e o canal anteriores', async () => {
    const user = userEvent.setup();
    const save = Promise.withResolvers();
    supabaseMock.rpc.mockImplementation((name) => name === 'save_shared_trip' ? save.promise : Promise.resolve({ data: [] }));
    render(<App />);
    await screen.findByRole('heading', { name: 'Alpha' });
    const update = supabaseMock.channel.mock.results[0].value.on.mock.calls[0][2];
    await comment(user, 'Só da primeira conta');
    await waitFor(() => expect(supabaseMock.rpc.mock.calls.some(([name]) => name === 'save_shared_trip')).toBe(true), { timeout: 2000 });
    const key = pendingSyncKey('user-1', 'trip-alpha');
    const original = localStorage.getItem(key);
    expect(original).toContain('Só da primeira conta');
    authEvent('SIGNED_IN', otherSession);
    await screen.findByText('member@example.test');
    act(() => update({ new: { ...trips[0], version: 2, state: { trip: { name: 'Antiga' } } } }));
    await act(async () => save.resolve({ data: { version: 2, conflict: false } }));
    expect(screen.getByRole('heading', { name: 'Alpha' })).toBeTruthy();
    expect(screen.queryByText('Só da primeira conta')).toBeNull();
    expect(localStorage.getItem(key)).toBe(original);
    await comment(user, 'Só da segunda conta');
    expect(JSON.parse(localStorage.getItem(pendingSyncKey('user-2', 'trip-alpha'))).state.comments)
      .toEqual([expect.objectContaining({ authorId: 'user-2', text: 'Só da segunda conta' })]);
  });

  it('AC-GESTAO-02 R05: seleção antiga acessível permite baixar a pendência sem atribuí-la à nova conta', async () => {
    localStorage.removeItem(ACTIVE_TRIP_KEY);
    localStorage.setItem(LEGACY_ACTIVE_TRIP_KEY, 'trip-beta');
    const legacy = JSON.stringify({ tripId: 'trip-beta', baseVersion: 1, state: { trip: { name: 'Antiga' } } });
    localStorage.setItem(LEGACY_PENDING_SYNC_KEY, legacy);
    render(<App />);
    await screen.findByRole('heading', { name: 'Beta' });
    expect(screen.getByRole('button', { name: 'Baixar cópia antiga' })).toBeTruthy();
    expect(localStorage.getItem(ACTIVE_TRIP_KEY)).toBe('trip-beta');
    expect(localStorage.getItem(LEGACY_PENDING_SYNC_KEY)).toBe(legacy);
    expect(localStorage.getItem(pendingSyncKey('user-1', 'trip-beta'))).toBeNull();
    expect(supabaseMock.rpc.mock.calls.some(([name]) => name === 'save_shared_trip')).toBe(false);
  });

  it('AC-CLOUD-01 AC-LOCAL-01 R06: recusa importar cópia inválida sem substituí-la pelo documento compartilhado', async () => {
    localStorage.setItem(LOCAL_TRIP_KEY, '{');
    const user = userEvent.setup();
    render(<App />);
    const dialog = within(await openTripManager(user));
    await user.click(dialog.getByRole('checkbox', { name: /Importar minha cópia local/ }));
    await user.click(dialog.getByRole('button', { name: 'Criar viagem compartilhada' }));
    expect(await dialog.findByText(/Não foi possível importar/)).toBeTruthy();
    expect(supabaseMock.rpc.mock.calls.some(([name]) => name === 'create_shared_trip')).toBe(false);
    expect(localStorage.getItem(LOCAL_TRIP_KEY)).toBe('{');
  });

  it('AC-HIST-01: atualização remota mantém notificação e mostra o autor e resumo recebidos', async () => {
    const user = userEvent.setup();
    let update;
    let history = [];
    supabaseMock.from.mockImplementation((table) => {
      if (table === 'trip_change_history') {
        const query = {
          select: vi.fn(() => query), eq: vi.fn(() => query), order: vi.fn(() => query),
          range: vi.fn(async () => ({ data: history, error: null })),
        };
        return query;
      }
      const query = { select: vi.fn(() => query), order: vi.fn(async () => ({ data: trips, error: null })) };
      return query;
    });
    supabaseMock.channel.mockImplementation(() => {
      const channel = {
        on: vi.fn((_event, _filter, callback) => { update = callback; return channel; }),
        subscribe: vi.fn(() => channel),
      };
      return channel;
    });
    render(<App />);
    await screen.findByRole('button', { name: 'Gerenciar viagens. Atual: Alpha' });
    await waitFor(() => expect(typeof update).toBe('function'));
    history = [{ version: 2, author_name: 'Marina', changed_at: '2027-01-02T12:00:00Z', changes: ['Hospedagens'] }];
    act(() => update({ new: { ...trips[0], version: 2, state: { ...trips[0].state, stays: [{ id: 's1' }] } } }));
    expect(await screen.findByText('Viagem atualizada')).toBeTruthy();
    await user.click(await screen.findByRole('button', { name: 'Marina · última alteração' }));
    expect(within(screen.getByRole('region', { name: 'Histórico de alterações' })).getByText('Hospedagens')).toBeTruthy();
  });

  it('AC-GESTAO-01: opens the accessible trip selection and closing keeps the active trip', async () => {
    const user = userEvent.setup();
    render(<App />);

    const dialog = await openTripManager(user);
    expect(within(dialog).getByText('Alpha')).toBeTruthy();
    expect(within(dialog).getByText('Beta')).toBeTruthy();

    await user.click(within(dialog).getAllByRole('button', { name: 'Fechar', exact: true }).pop());

    await waitFor(() => expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Alpha' })).toBeTruthy());
    expect(window.localStorage.getItem(ACTIVE_TRIP_KEY)).toBe('trip-alpha');
  });

  it('AC-GESTAO-02: switches trips and restores each trip’s own records when switching back', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('button', { name: 'Gerenciar viagens. Atual: Alpha' });

    await user.click(screen.getAllByRole('button', { name: 'Lugares e atividades', exact: true })[0]);
    expect(await screen.findByRole('heading', { name: 'Lugar Alpha' })).toBeTruthy();

    const dialog = await openTripManager(user);
    await user.click(within(dialog).getByRole('button', { name: 'Abrir' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Beta' })).toBeTruthy());
    expect(await screen.findByRole('heading', { name: 'Lugar Beta' })).toBeTruthy();
    expect(window.localStorage.getItem(ACTIVE_TRIP_KEY)).toBe('trip-beta');

    const reopenedDialog = await openTripManager(user);
    await user.click(within(reopenedDialog).getByRole('button', { name: 'Abrir' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Alpha' })).toBeTruthy());
    expect(await screen.findByRole('heading', { name: 'Lugar Alpha' })).toBeTruthy();
    expect(window.localStorage.getItem(ACTIVE_TRIP_KEY)).toBe('trip-alpha');
  });

  it('AC-NAV-05: o breadcrumb retorna à visão geral da viagem compartilhada selecionada', async () => {
    const user = userEvent.setup();
    render(<App />);
    const dialog = await openTripManager(user);
    await user.click(within(dialog).getByRole('button', { name: 'Abrir' }));
    await screen.findByRole('button', { name: 'Gerenciar viagens. Atual: Beta' });
    await user.click(screen.getByRole('button', { name: 'Orçamento' }));
    const breadcrumb = screen.getByRole('navigation', { name: 'Caminho da página' });
    await user.click(within(breadcrumb).getByRole('link', { name: 'Beta' }));
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('heading', { name: 'Beta' })).toBeTruthy();
    expect(window.localStorage.getItem(ACTIVE_TRIP_KEY)).toBe('trip-beta');
    await user.click(within(breadcrumb).getByRole('button', { name: 'Minhas viagens' }));
    expect(screen.getByRole('dialog', { name: 'Minhas viagens' })).toBeTruthy();
  });

  it('AC-GESTAO-03: creates a new empty trip unless local import is explicitly selected', async () => {
    const user = userEvent.setup();
    const createdTrip = {
      id: 'trip-new',
      name: 'Nova viagem',
      owner_id: 'user-1',
      version: 1,
      state: { trip: { name: 'Nova viagem' }, activities: [] },
    };
    supabaseMock.rpc.mockResolvedValue({ data: createdTrip, error: null });
    render(<App />);

    const dialog = await openTripManager(user);
    const nameField = within(dialog).getByLabelText('Nome da viagem');
    await user.clear(nameField);
    await user.type(nameField, 'Nova viagem');
    await user.click(within(dialog).getByRole('button', { name: 'Criar viagem compartilhada' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Nova viagem' })).toBeTruthy());
    const [, args] = supabaseMock.rpc.mock.calls.find(([name]) => name === 'create_shared_trip');
    expect(args.p_name).toBe('Nova viagem');
    expect(args.p_state.activities).toEqual([]);
    expect(args.p_state.stops).toEqual([]);
  });

  it('AC-GESTAO-03: a rejected invite token leaves the current trip selected', async () => {
    const user = userEvent.setup();
    supabaseMock.rpc.mockResolvedValue({ data: null, error: new Error('Convite inválido') });
    render(<App />);

    const dialog = await openTripManager(user);
    await user.type(within(dialog).getByLabelText('Token do convite'), 'token-inválido');
    await user.click(within(dialog).getByRole('button', { name: 'Aceitar convite' }));

    expect((await within(dialog).findByRole('alert')).textContent).toContain('Convite inválido');
    expect(window.localStorage.getItem(ACTIVE_TRIP_KEY)).toBe('trip-alpha');
    expect(screen.getByRole('button', { name: 'Gerenciar viagens. Atual: Alpha' })).toBeTruthy();
  });

  it('AC-GESTAO-04 AC-DIALOGO-01: requires confirmation before deleting a trip', async () => {
    const user = userEvent.setup();
    render(<App />);
    const dialog = await openTripManager(user);
    const betaTrip = within(dialog).getByText('Beta').closest('article');
    const deleteButton = within(betaTrip).getByRole('button', { name: 'Excluir' });

    await user.click(deleteButton);
    const confirmDialog = screen.getByRole('dialog', { name: 'Excluir viagem' });
    expect(dialog.closest('[inert]')).toBeTruthy();
    expect(confirmDialog.textContent).toContain('Todos os dados, membros e convites serão removidos.');
    await user.click(within(confirmDialog).getByRole('button', { name: 'Cancelar' }));
    expect(dialog.closest('[inert]')).toBeNull();
    expect(document.activeElement).toBe(deleteButton);
    expect(supabaseMock.rpc.mock.calls.some(([name]) => name === 'delete_shared_trip')).toBe(false);
    expect(within(dialog).getByText('Beta')).toBeTruthy();
    supabaseMock.rpc.mockResolvedValueOnce({ data: { id: 'trip-beta', deleted: true }, error: null });
    await user.click(deleteButton);
    await user.click(within(screen.getByRole('dialog', { name: 'Excluir viagem' })).getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(supabaseMock.rpc).toHaveBeenCalledWith('delete_shared_trip', { p_trip_id: 'trip-beta' }));
    expect(await within(dialog).findByText('A viagem “Beta” foi excluída.')).toBeTruthy();
  });
});
