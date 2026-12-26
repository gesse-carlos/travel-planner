import { beforeEach, expect, it, vi } from 'vitest';
import { subscribeToTrip } from './realtime.js';

const client = vi.hoisted(() => ({ channel: vi.fn(), removeChannel: vi.fn(), from: vi.fn() }));
vi.mock('../../lib/supabase.js', () => ({ supabase: client }));
beforeEach(() => vi.resetAllMocks());

const trip = { id: 't', version: 2, state: {} };

function connect() {
  const channel = { on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() };
  const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn() };
  client.channel.mockReturnValue(channel);
  client.from.mockReturnValue(query);
  const handlers = { onTrip: vi.fn(), onConnected: vi.fn(), onError: vi.fn() };
  const stop = subscribeToTrip('t', handlers);
  const update = channel.on.mock.calls[0][2];
  const status = channel.subscribe.mock.calls[0][0];
  return { channel, query, stop, status, update, ...handlers };
}

it('AC-SERVICOS-04: filtra eventos da viagem e relê a versão a cada conexão', async () => {
  const { channel, query, status, update, onTrip, onConnected, onError } = connect();
  expect(client.channel).toHaveBeenCalledWith('shared-trip-t');
  expect(channel.on).toHaveBeenCalledWith('postgres_changes', {
    event: 'UPDATE', schema: 'public', table: 'trips', filter: 'id=eq.t',
  }, expect.any(Function));
  query.maybeSingle.mockResolvedValueOnce({ data: trip }).mockResolvedValueOnce({ data: null });
  status('SUBSCRIBED');
  await vi.waitFor(() => expect(onTrip).toHaveBeenCalledWith(trip));
  update({ new: { ...trip, id: 'outra' } });
  update({ new: { ...trip, version: 3 } });
  expect(onTrip).toHaveBeenCalledTimes(2);
  expect(onTrip).toHaveBeenLastCalledWith({ ...trip, version: 3 });
  status('TIMED_OUT');
  expect(onError).toHaveBeenCalledWith(expect.stringContaining('indisponível'));
  status('SUBSCRIBED');
  await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(expect.stringContaining('não está mais disponível')));
  expect(onConnected).toHaveBeenCalledTimes(2);
});

it('AC-SERVICOS-04: ignora releituras antigas e eventos após remover o canal', async () => {
  const { channel, query, stop, status, update, onTrip, onError } = connect();
  query.maybeSingle.mockResolvedValueOnce({ data: trip }).mockResolvedValueOnce({ error: new Error('Sem conexão') });
  status('SUBSCRIBED');
  status('SUBSCRIBED');
  await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(expect.stringContaining('Sem conexão')));
  query.maybeSingle.mockResolvedValueOnce({ data: trip });
  status('SUBSCRIBED');
  stop();
  stop();
  update({ new: trip });
  status('CHANNEL_ERROR');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(client.removeChannel).toHaveBeenCalledExactlyOnceWith(channel);
  expect(onError).toHaveBeenCalledOnce();
  expect(onTrip).not.toHaveBeenCalled();
});
