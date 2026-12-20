import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

const client = vi.hoisted(() => ({ auth: { getSession: vi.fn(), onAuthStateChange: vi.fn() }, from: vi.fn(), channel: vi.fn(), removeChannel: vi.fn(), rpc: vi.fn(), storage: { from: vi.fn() } }));
const storage = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn(), getPublicUrl: vi.fn(), createSignedUrl: vi.fn() }));
vi.mock('./lib/supabase.js', () => ({ supabase: client, cloudConfigured: true }));
const session = { user: { id: 'me', email: 'me@example.test' } };
const trip = { id: 'trip', name: 'Praia', owner_id: 'me', version: 1, state: { trip: { name: 'Praia', icon: 'plane' }, comments: [{ id: 'c', text: 'Olá', authorId: 'other', createdAt: '2027-01-01' }] } };

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  trip.owner_id = 'me';
  delete trip.icon_path;
  client.rpc.mockReset().mockResolvedValue({ data: null, error: null });
  client.auth.getSession.mockResolvedValue({ data: { session }, error: null });
  client.auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  client.storage.from.mockReturnValue(storage);
  storage.upload.mockResolvedValue({ error: null });
  storage.remove.mockResolvedValue({ error: null });
  storage.createSignedUrl.mockImplementation(async (path) => ({ data: { signedUrl: `https://example.test/signed/${path}` }, error: null }));
  storage.getPublicUrl.mockImplementation((path) => ({ data: { publicUrl: `https://example.test/${path}` } }));
  client.from.mockImplementation((table) => {
    if (table === 'user_profiles') return {
      select: vi.fn().mockResolvedValue({ data: [{ user_id: 'me', icon: 'heart' }, { user_id: 'other', icon: null, photo_path: 'other/photo.png' }], error: null }),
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
  const button = await screen.findByRole('button', { name: 'Editar perfil' });
  await waitFor(() => expect(button.closest('.profile').querySelector('.profile-avatar svg')).toBeTruthy());
  expect(screen.getByText('Olá').closest('.comment-row').querySelector('.profile-avatar img').src).toBe('https://example.test/other/photo.png');
  await user.click(button);
  const dialog = screen.getByRole('dialog', { name: 'Editar perfil' });
  expect(within(dialog).getByRole('radio', { name: 'Coração' }).checked).toBe(true);
  await user.click(within(dialog).getByRole('radio', { name: 'Calendário' }));
  await user.click(within(dialog).getByRole('button', { name: 'Salvar perfil' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar perfil' })).toBeNull());
  const upsert = client.from.mock.results.map((result) => result.value.upsert).find((mock) => mock?.mock.calls.length);
  expect(upsert).toHaveBeenCalledWith({ user_id: 'me', icon: 'calendar', photo_path: null, display_name: null });
});

it('AC-PERFIL-01: mantém dados e ações do perfil em regiões separadas', async () => {
  render(<App />);
  const profile = (await screen.findByRole('button', { name: 'Editar perfil' })).closest('.profile');
  expect(profile.querySelector('.profile-details').textContent).toContain('me@example.test');
  expect(profile.querySelector('.profile-details').textContent).toContain('Proprietário da viagem');
  expect(within(profile.querySelector('.profile-actions')).getByRole('button', { name: 'Convidar colaborador' })).toBeTruthy();
  expect(profile.querySelector('.profile-details').querySelector('button')).toBeNull();
});

it('AC-FOTO-01: envia foto própria, salva perfil e exibe em perfil e notas', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Editar perfil' }));
  const dialog = screen.getByRole('dialog', { name: 'Editar perfil' });
  const file = new File(['image'], 'foto.png', { type: 'image/png' });
  await user.upload(within(dialog).getByLabelText(/Ou escolha uma foto/), file);
  await user.click(within(dialog).getByRole('button', { name: 'Salvar perfil' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar perfil' })).toBeNull());
  const path = storage.upload.mock.calls[0][0];
  expect(path).toMatch(/^me\/[0-9a-f-]+\.png$/);
  expect(storage.upload).toHaveBeenCalledWith(path, file, { contentType: 'image/png', upsert: false });
  const upsert = client.from.mock.results.map((result) => result.value.upsert).find((mock) => mock?.mock.calls.length);
  expect(upsert).toHaveBeenCalledWith({ user_id: 'me', icon: null, photo_path: path, display_name: null });
  expect(screen.getByRole('button', { name: 'Editar perfil' }).closest('.profile').querySelector('img').src).toBe(`https://example.test/${path}`);
});

it('AC-FOTO-01: informa falha de autorização sem salvar perfil', async () => {
  storage.upload.mockResolvedValueOnce({ error: new Error('Acesso negado') });
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Editar perfil' }));
  const dialog = screen.getByRole('dialog', { name: 'Editar perfil' });
  await user.upload(within(dialog).getByLabelText(/Ou escolha uma foto/), new File(['x'], 'foto.png', { type: 'image/png' }));
  await user.click(within(dialog).getByRole('button', { name: 'Salvar perfil' }));
  expect((await within(dialog).findByRole('alert')).textContent).toContain('Acesso negado');
  expect(client.from.mock.results.every((result) => !result.value.upsert?.mock.calls.length)).toBe(true);
});

it('AC-FOTO-01: orienta quando o bucket está ausente e mantém a foto selecionada', async () => {
  storage.upload.mockResolvedValueOnce({ error: { status: 400, message: 'Bucket not found' } });
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Editar perfil' }));
  const dialog = screen.getByRole('dialog', { name: 'Editar perfil' });
  await user.upload(within(dialog).getByLabelText(/Ou escolha uma foto/), new File(['x'], 'foto.webp', { type: 'image/webp' }));
  await user.click(within(dialog).getByRole('button', { name: 'Salvar perfil' }));
  const message = (await within(dialog).findByRole('alert')).textContent;
  expect(message).toContain('administrador');
  expect(message).toContain('migrations pendentes');
  expect(message).toContain('Bucket not found');
  expect(within(dialog).getByText('Foto selecionada: foto.webp')).toBeTruthy();
  expect(client.from.mock.results.every((result) => !result.value.upsert?.mock.calls.length)).toBe(true);
});

it('AC-FOTO-01: remove o novo arquivo se salvar o perfil falhar e exibe o erro', async () => {
  const original = client.from.getMockImplementation();
  client.from.mockImplementation((table) => table === 'user_profiles'
    ? { ...original(table), upsert: vi.fn().mockResolvedValue({ error: new Error('falha no perfil') }) }
    : original(table));
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Editar perfil' }));
  const dialog = screen.getByRole('dialog', { name: 'Editar perfil' });
  await user.upload(within(dialog).getByLabelText(/Ou escolha uma foto/), new File(['x'], 'foto.png', { type: 'image/png' }));
  await user.click(within(dialog).getByRole('button', { name: 'Salvar perfil' }));
  expect((await within(dialog).findByRole('alert')).textContent).toContain('falha no perfil');
  expect(storage.remove).toHaveBeenCalledWith([storage.upload.mock.calls[0][0]]);
});

it('AC-SCHEMA-01: restringe erro de perfil ao diálogo e permite recuperar a escolha', async () => {
  const original = client.from.getMockImplementation();
  const select = vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST205', message: 'user_profiles missing in schema cache' } });
  client.from.mockImplementation((table) => table === 'user_profiles'
    ? { select }
    : original(table));
  const user = userEvent.setup();
  render(<App />);
  const profileButton = await screen.findByRole('button', { name: 'Editar perfil' });
  await waitFor(() => expect(select).toHaveBeenCalled());
  await user.click(profileButton);
  let dialog = screen.getByRole('dialog', { name: 'Editar perfil' });
  expect((await within(dialog).findByRole('alert')).textContent).toContain('aplicar as migrations pendentes');
  expect(within(dialog).getByRole('alert').textContent).toContain('user_profiles missing in schema cache');
  expect(within(dialog).queryByRole('button', { name: 'Salvar perfil' })).toBeNull();
  await user.click(within(dialog).getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByText(/Não foi possível carregar os ícones de perfil/)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Cronograma' }));
  expect(screen.queryByText(/Não foi possível carregar os ícones de perfil/)).toBeNull();
  await user.click(profileButton);
  dialog = screen.getByRole('dialog', { name: 'Editar perfil' });
  client.from.mockImplementation(original);
  await user.click(within(dialog).getByRole('button', { name: 'Tentar novamente' }));
  await waitFor(() => expect(within(dialog).queryByRole('alert')).toBeNull());
  expect(within(dialog).getByRole('radio', { name: 'Coração' }).checked).toBe(true);
  await user.click(within(dialog).getByRole('button', { name: 'Salvar perfil' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar perfil' })).toBeNull());
  const upsert = client.from.mock.results.map((result) => result.value.upsert).find((mock) => mock?.mock.calls.length);
  expect(upsert).toHaveBeenCalledWith({ user_id: 'me', icon: 'heart', photo_path: null, display_name: null });
});

it('AC-NOME-01: edita e persiste o nome sem remover a foto, e o recupera ao reabrir', async () => {
  const original = client.from.getMockImplementation();
  const upsert = vi.fn().mockResolvedValue({ error: null });
  let profile = { user_id: 'me', icon: null, photo_path: 'me/photo.png', display_name: 'Anterior' };
  upsert.mockImplementation(async (value) => { profile = value; return { error: null }; });
  client.from.mockImplementation((table) => table === 'user_profiles'
    ? { select: vi.fn().mockImplementation(async () => ({ data: [profile], error: null })), upsert }
    : original(table));
  const user = userEvent.setup();
  const { unmount } = render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Editar perfil' }));
  const name = await screen.findByLabelText('Nome de exibição');
  await waitFor(() => expect(name.value).toBe('Anterior'));
  const summary = screen.getByRole('button', { name: 'Editar perfil' }).closest('.profile').querySelector('.profile-details strong');
  expect(summary.textContent).toBe('Anterior');
  expect(summary.title).toBe('Anterior');
  await user.clear(name);
  await user.type(name, '  Marina  ');
  await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
  await waitFor(() => expect(upsert).toHaveBeenCalledWith({ user_id: 'me', icon: null, photo_path: 'me/photo.png', display_name: 'Marina' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(summary.textContent).toBe('Marina');
  expect(summary.title).toBe('Marina');
  await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
  expect(screen.getByLabelText('Nome de exibição').value).toBe('Marina');
  unmount();
  render(<App />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Editar perfil' }).closest('.profile').querySelector('.profile-details strong').textContent).toBe('Marina'));
});

it('AC-PERFIL-01: usa email apenas quando o nome do perfil está ausente ou em branco', async () => {
  const original = client.from.getMockImplementation();
  client.from.mockImplementation((table) => table === 'user_profiles'
    ? { select: vi.fn().mockResolvedValue({ data: [{ user_id: 'me', display_name: '   ' }], error: null }) }
    : original(table));
  render(<App />);
  const profile = (await screen.findByRole('button', { name: 'Editar perfil' })).closest('.profile');
  await waitFor(() => expect(profile.querySelector('.profile-details strong').textContent).toBe('me@example.test'));
  expect(profile.querySelector('.profile-details strong').title).toBe('me@example.test');
});

it('AC-NOME-01: informa falha de salvamento sem fechar ou perder o nome digitado', async () => {
  const original = client.from.getMockImplementation();
  client.from.mockImplementation((table) => table === 'user_profiles'
    ? { ...original(table), upsert: vi.fn().mockResolvedValue({ error: new Error('falha no perfil') }) }
    : original(table));
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Editar perfil' }));
  await user.type(screen.getByLabelText('Nome de exibição'), 'Marina');
  await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
  expect((await screen.findByRole('alert')).textContent).toContain('falha no perfil');
  expect(screen.getByLabelText('Nome de exibição').value).toBe('Marina');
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

it('AC-ICONES-02, AC-VISAO-02: proprietário envia a imagem da viagem, substitui a anterior e sincroniza o caminho', async () => {
  const user = userEvent.setup();
  trip.icon_path = 'trip/old.png';
  client.rpc.mockImplementation(async (name, args) => {
    if (name === 'set_shared_trip_icon') {
      return { data: { conflict: false, id: 'trip', name: 'Praia', state: trip.state, icon_path: args.p_icon_path, version: 2 }, error: null };
    }
    if (name === 'save_shared_trip') return { data: { conflict: false, state: args.p_state, version: 3 }, error: null };
    return { data: null, error: null };
  });
  render(<App />);
  const switcher = await screen.findByRole('button', { name: 'Gerenciar viagens. Atual: Praia' });
  await waitFor(() => expect(switcher.querySelector('.trip-avatar img')?.src).toBe('https://example.test/signed/trip/old.png'));
  await user.click(screen.getByRole('button', { name: 'Editar viagem' }));
  const dialog = screen.getByRole('dialog', { name: 'Editar viagem' });
  const image = new File(['image'], 'nova.png', { type: 'image/png' });
  await user.upload(within(dialog).getByLabelText(/Ou escolha uma imagem/), image);
  await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
  await waitFor(() => expect(client.rpc).toHaveBeenCalledWith('set_shared_trip_icon', expect.objectContaining({
    p_trip_id: 'trip',
    p_expected_version: 1,
    p_icon_path: expect.stringMatching(/^trip\/[0-9a-f-]+\.png$/),
  })));
  const path = storage.upload.mock.calls[0][0];
  expect(storage.upload).toHaveBeenCalledWith(path, image, { contentType: 'image/png', upsert: false });
  expect(storage.remove).toHaveBeenCalledWith(['trip/old.png']);
  await waitFor(() => expect(switcher.querySelector('.trip-avatar img')?.src).toBe(`https://example.test/signed/${path}`));
  delete trip.icon_path;
});

it('AC-ICONES-02: membro não recebe o controle para enviar ícone da viagem', async () => {
  const ownerId = trip.owner_id;
  trip.owner_id = 'another-user';
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Editar viagem' }));
  expect(screen.queryByLabelText(/Ou escolha uma imagem/)).toBeNull();
  trip.owner_id = ownerId;
});
