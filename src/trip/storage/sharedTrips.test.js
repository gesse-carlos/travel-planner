import { beforeEach, expect, it, vi } from 'vitest';
import { createSharedTrip, deleteSharedTrip, fetchSharedTrip, listSharedTrips, saveSharedTrip, setSharedTripIcon } from './sharedTrips.js';
import { fetchTripIconUrls, getTripIconSignature } from './tripIcons.js';

const client = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), storage: { from: vi.fn() } }));
vi.mock('../../lib/supabase.js', () => ({ supabase: client }));
beforeEach(() => vi.resetAllMocks());

const state = { trip: { name: 'Praia' } };
const trip = { id: 't', version: 1, state };

it('AC-SERVICOS-03: lista por atualização e relê apenas a viagem solicitada', async () => {
  const query = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data: [trip] }),
    maybeSingle: vi.fn().mockResolvedValueOnce({ data: trip }).mockResolvedValueOnce({ data: null }),
  };
  client.from.mockReturnValue(query);
  await expect(listSharedTrips()).resolves.toEqual([trip]);
  expect(client.from).toHaveBeenCalledWith('trips');
  expect(query.order).toHaveBeenCalledWith('updated_at', { ascending: false });
  await expect(fetchSharedTrip('t')).resolves.toEqual(trip);
  expect(query.eq).toHaveBeenCalledWith('id', 't');
  await expect(fetchSharedTrip('t')).resolves.toBeNull();
  query.order.mockResolvedValue({ data: [{ ...trip, state: null }] });
  await expect(listSharedTrips()).rejects.toThrow(/inválida/);
});

it('AC-SERVICOS-03: cria pelo nome e recusa a confirmação de exclusão de outra viagem', async () => {
  client.rpc.mockResolvedValueOnce({ data: trip }).mockResolvedValueOnce({ data: { id: 'outra', deleted: true } });
  await expect(createSharedTrip(' Praia ', state)).resolves.toEqual(trip);
  expect(client.rpc).toHaveBeenCalledWith('create_shared_trip', { p_name: 'Praia', p_state: state });
  await expect(deleteSharedTrip('t')).rejects.toThrow(/exclusão/);
  expect(client.rpc).toHaveBeenCalledWith('delete_shared_trip', { p_trip_id: 't' });
});

it('AC-SERVICOS-03: envia versão esperada e distingue gravação, conflito, resposta inválida e erro de rede', async () => {
  const saved = { ...trip, conflict: false, version: 2 };
  const conflict = { ...trip, conflict: true, version: 3, state: { trip: { name: 'Serra' } } };
  client.rpc.mockResolvedValueOnce({ data: saved })
    .mockResolvedValueOnce({ data: conflict })
    .mockResolvedValueOnce({ data: { ...saved, version: null } })
    .mockResolvedValueOnce({ data: { ...saved, version: 1 } })
    .mockResolvedValueOnce({ error: new Error('Sem conexão') });
  await expect(saveSharedTrip('t', 1, state)).resolves.toEqual(saved);
  expect(client.rpc).toHaveBeenCalledWith('save_shared_trip', { p_trip_id: 't', p_expected_version: 1, p_state: state });
  await expect(saveSharedTrip('t', 1, state)).resolves.toEqual(conflict);
  await expect(saveSharedTrip('t', 1, state)).rejects.toThrow(/gravação/);
  await expect(saveSharedTrip('t', 1, state)).rejects.toThrow(/gravação/);
  await expect(saveSharedTrip('t', 1, state)).rejects.toThrow('Sem conexão');
});

it('AC-SERVICOS-03: mantém os ícones disponíveis se uma URL não puder ser assinada e rejeita troca em conflito', async () => {
  const error = new Error('Sem permissão');
  const createSignedUrl = vi.fn().mockResolvedValueOnce({ data: { signedUrl: 'https://example.test/icone' } })
    .mockResolvedValueOnce({ error });
  client.storage.from.mockReturnValue({ createSignedUrl });
  const icons = await fetchTripIconUrls([{ id: 't', icon_path: 't/a.png' }, { id: 'u', icon_path: 'u/b.png' }, { id: 'v' }]);
  expect(icons).toEqual({ urls: { t: 'https://example.test/icone' }, error });
  expect(createSignedUrl).toHaveBeenCalledTimes(2);
  client.rpc.mockResolvedValueOnce({ data: { ...trip, version: 2, conflict: true } });
  await expect(setSharedTripIcon('t', 1, null)).rejects.toThrow(/viagem mudou/);
  expect(client.rpc).toHaveBeenCalledWith('set_shared_trip_icon', { p_trip_id: 't', p_expected_version: 1, p_icon_path: null });
});

it('AC-SERVICOS-03: mantém a assinatura dos ícones quando só a ordem ou os metadados da viagem mudam', () => {
  const first = getTripIconSignature([
    { id: 'u', name: 'Viagem B', icon_path: 'u/b.png' },
    { id: 't', name: 'Viagem A', icon_path: 't/a.png' },
  ]);
  const sameIcons = getTripIconSignature([
    { id: 't', name: 'Novo nome', icon_path: 't/a.png' },
    { id: 'u', name: 'Viagem B', icon_path: 'u/b.png' },
  ]);
  const changedIcon = getTripIconSignature([
    { id: 't', name: 'Novo nome', icon_path: 't/c.png' },
    { id: 'u', name: 'Viagem B', icon_path: 'u/b.png' },
  ]);
  expect(sameIcons).toBe(first);
  expect(changedIcon).not.toBe(first);
});
