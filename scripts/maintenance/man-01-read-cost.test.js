import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchProfiles } from '../../src/features/account/services/profiles.js';
import { fetchTripHistory } from '../../src/features/collaboration/services/history.js';
import { fetchTripParticipants } from '../../src/features/collaboration/services/participants.js';
import { fetchSharedTrip, listSharedTrips } from '../../src/trip/storage/sharedTrips.js';

const client = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  storage: { from: vi.fn() },
}));

vi.mock('../../src/lib/supabase.js', () => ({ supabase: client }));

const encoder = new TextEncoder();
const byteLength = (value) => encoder.encode(typeof value === 'string' ? value : JSON.stringify(value)).byteLength;
const round = (value) => Number(value.toFixed(3));

const tripState = {
  trip: {
    name: 'Eurotrip 2027',
    startDate: '2027-05-01',
    totalDays: 12,
    travelers: ['Bia', 'Caio', 'Duda'],
  },
  stops: [
    { id: 'stop-1', city: 'Lisboa', country: 'Portugal', startDate: '2027-05-01', endDate: '2027-05-04' },
    { id: 'stop-2', city: 'Madri', country: 'Espanha', startDate: '2027-05-05', endDate: '2027-05-08' },
    { id: 'stop-3', city: 'Roma', country: 'Itália', startDate: '2027-05-09', endDate: '2027-05-12' },
  ],
  activities: [
    { id: 'activity-1', name: 'Museu', city: 'Lisboa', date: '2027-05-02', notes: 'Entrada reservada' },
    { id: 'activity-2', name: 'Palácio', city: 'Madri', date: '2027-05-06', notes: 'Chegar cedo' },
  ],
  stays: [{ id: 'stay-1', name: 'Hotel central', city: 'Lisboa', checkIn: '2027-05-01', checkOut: '2027-05-04' }],
  budgets: [{ id: 'budget-1', name: 'Hospedagem', estimated: 900, actual: 850, currency: 'EUR' }],
  comments: [{ id: 'comment-1', text: 'Confirmar trem para Roma', createdAt: '2027-02-01T10:00:00.000Z' }],
};

const trips = [
  {
    id: 'trip-a', name: 'Eurotrip 2027', state: tripState, version: 14,
    updated_at: '2027-02-10T10:00:00.000Z', owner_id: 'user-a', icon_path: null,
  },
  {
    id: 'trip-b', name: 'Serra 2027', state: { ...tripState, trip: { ...tripState.trip, name: 'Serra 2027' } }, version: 3,
    updated_at: '2027-02-09T10:00:00.000Z', owner_id: 'user-a', icon_path: null,
  },
];

const profiles = [
  { user_id: 'user-a', icon: 'heart', photo_path: null, display_name: 'Bia' },
  { user_id: 'user-b', icon: 'pin', photo_path: null, display_name: 'Caio' },
  { user_id: 'user-c', icon: null, photo_path: null, display_name: 'Duda' },
];

const participants = [
  { user_id: 'user-a', display_name: 'Bia', icon: 'heart', photo_path: null },
  { user_id: 'user-b', display_name: 'Caio', icon: 'pin', photo_path: null },
  { user_id: 'user-c', display_name: 'Duda', icon: null, photo_path: null },
];

const history = Array.from({ length: 20 }, (_, index) => ({
  version: 14 - index,
  author_name: index % 2 ? 'Caio' : 'Bia',
  changed_at: `2027-02-${String(10 - Math.min(index, 8)).padStart(2, '0')}T10:00:00.000Z`,
  changes: index % 2 ? ['Cronograma'] : ['Hospedagens', 'Orçamento'],
}));

function queryFor(table) {
  if (table === 'trips') {
    return {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: trips, error: null }),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: trips[0], error: null }),
    };
  }
  if (table === 'user_profiles') {
    return { select: vi.fn().mockResolvedValue({ data: profiles, error: null }) };
  }
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValue({ data: history, error: null }),
  };
}

async function timedRead(samples, metadata, read, payload = null) {
  const started = performance.now();
  const result = await read();
  const value = payload === null ? result : payload;
  samples.push({
    ...metadata,
    bytes: byteLength(value),
    durationMs: round(performance.now() - started),
  });
  return result;
}

function summarize(samples) {
  const groups = new Map();
  for (const sample of samples) {
    const key = [sample.scope, sample.operation, sample.tripId || 'all', sample.version || 'n/a'].join('|');
    const group = groups.get(key) || { ...sample, count: 0, totalBytes: 0, durations: [] };
    group.count += 1;
    group.totalBytes += sample.bytes;
    group.durations.push(sample.durationMs);
    groups.set(key, group);
  }
  return [...groups.values()].map(({ durations, ...group }) => ({
    ...group,
    totalBytes: group.totalBytes,
    avgBytes: round(group.totalBytes / group.count),
    minMs: Math.min(...durations),
    maxMs: Math.max(...durations),
    avgMs: round(durations.reduce((sum, value) => sum + value, 0) / durations.length),
  }));
}

describe('MAN-01 D08 — medição de custo de leituras', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    client.from.mockImplementation((table) => queryFor(table));
    client.rpc.mockResolvedValue({ data: participants, error: null });
  });

  it('mede bytes, frequência e tempo por fluxo, viagem e versão sem otimizar', async () => {
    const samples = [];
    const repetitions = 10;
    const localRaw = JSON.stringify(tripState);

    for (let index = 0; index < repetitions; index += 1) {
      await timedRead(samples, { scope: 'local', operation: 'local-document', tripId: null, version: null },
        async () => JSON.parse(localRaw), localRaw);
      await timedRead(samples, { scope: 'shared', operation: 'workspace-list', tripId: null, version: null },
        () => listSharedTrips());
      await timedRead(samples, { scope: 'shared', operation: 'selected-trip', tripId: 'trip-a', version: 14 },
        () => fetchSharedTrip('trip-a'));
      await timedRead(samples, { scope: 'shared', operation: 'profiles', tripId: 'trip-a', version: 14 },
        () => fetchProfiles());
      await timedRead(samples, { scope: 'shared', operation: 'participants', tripId: 'trip-a', version: 14 },
        () => fetchTripParticipants('trip-a', client));
      await timedRead(samples, { scope: 'shared', operation: 'history-page', tripId: 'trip-a', version: 14 },
        () => fetchTripHistory('trip-a', 0, client));
    }

    const summary = summarize(samples);
    const listBytesByTrip = trips.map((trip) => ({ tripId: trip.id, version: trip.version, bytes: byteLength(trip) }));
    const report = {
      repetitions,
      samples: summary,
      workspaceList: {
        totalBytes: byteLength(trips),
        byTrip: listBytesByTrip,
      },
      caveat: 'Tempo mede o adaptador de serviço sob teste; não inclui rede, TLS, RLS ou latência de produção.',
    };

    expect(summary).toHaveLength(6);
    expect(summary.every((sample) => sample.count === repetitions && sample.bytes > 0)).toBe(true);
    expect(listBytesByTrip.every((sample) => sample.bytes > 0)).toBe(true);
    expect(client.from).toHaveBeenCalledTimes(repetitions * 4);
    expect(client.rpc).toHaveBeenCalledTimes(repetitions);
    process.stdout.write(`\nMAN-01-D08 ${JSON.stringify(report)}\n`);
  });
});
