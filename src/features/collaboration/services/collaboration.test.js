import { beforeEach, expect, it, vi } from 'vitest';
import { acceptTripInvite, createTripInvite } from './invitations.js';
import { fetchTripParticipants } from './participants.js';
import { fetchTripHistory } from './history.js';

const client = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock('../../../lib/supabase.js', () => ({ supabase: client }));
beforeEach(() => vi.resetAllMocks());

it('AC-SERVICOS-02: cria convite pelo email e exige identificação da viagem no aceite', async () => {
  const invite = { token: 'teste', expires_at: '2027-02-01T00:00:00Z' };
  client.rpc.mockResolvedValueOnce({ data: invite }).mockResolvedValueOnce({ data: { id: 't' } });
  await expect(createTripInvite('t', ' a@example.test ')).resolves.toEqual(invite);
  expect(client.rpc).toHaveBeenCalledWith('create_trip_invite', { p_trip_id: 't', p_email: 'a@example.test' });
  await expect(acceptTripInvite(' teste ')).resolves.toEqual({ id: 't' });
  expect(client.rpc).toHaveBeenCalledWith('accept_trip_invite', { p_token: 'teste' });
  client.rpc.mockResolvedValue({ data: {} });
  await expect(createTripInvite('t', 'a@example.test')).rejects.toThrow(/validade do convite/);
  await expect(acceptTripInvite('teste')).rejects.toThrow(/identificar a viagem/);
});

it('AC-SERVICOS-02: diferencia lista de participantes vazia, resposta inválida e erro de acesso', async () => {
  client.rpc.mockResolvedValueOnce({ data: [] })
    .mockResolvedValueOnce({ data: [null] })
    .mockResolvedValueOnce({ error: new Error('Acesso negado') });
  await expect(fetchTripParticipants('t')).resolves.toEqual([]);
  expect(client.rpc).toHaveBeenCalledWith('get_trip_participants', { p_trip_id: 't' });
  await expect(fetchTripParticipants('t')).rejects.toThrow(/inválida/);
  await expect(fetchTripParticipants('t')).rejects.toThrow('Acesso negado');
});

it('AC-SERVICOS-02: ordena histórico por versão e reserva a linha adicional para indicar a próxima página', async () => {
  const rows = Array.from({ length: 21 }, (_, index) => ({ version: 21 - index, changes: ['Notas'] }));
  const query = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValueOnce({ data: rows }).mockResolvedValueOnce({ data: rows.slice(-1) }),
  };
  client.from.mockReturnValue(query);
  await expect(fetchTripHistory('t', 20)).resolves.toEqual({ entries: rows.slice(0, 20), hasMore: true });
  expect(client.from).toHaveBeenCalledWith('trip_change_history');
  expect(query.eq).toHaveBeenCalledWith('trip_id', 't');
  expect(query.order).toHaveBeenCalledWith('version', { ascending: false });
  expect(query.range).toHaveBeenCalledWith(20, 40);
  await expect(fetchTripHistory('t', 40)).resolves.toEqual({ entries: rows.slice(-1), hasMore: false });
});
