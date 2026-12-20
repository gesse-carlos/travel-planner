import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDashboardStaySummaries,
  removeCollectionItem,
  saveCollectionItem,
} from './dashboard.js';

const destinations = [
  { id: 'london', name: 'Londres', city: 'Londres', type: 'destination' },
  { id: 'rome', name: 'Roma', city: 'Roma', type: 'destination' },
];

test('a stay created for a destination appears in the dashboard summary immediately', () => {
  const stays = saveCollectionItem([], null, {
    name: 'Hotel Roma',
    city: 'Roma',
    status: 'A reservar',
  }, 'hotel-1');

  const summaries = getDashboardStaySummaries(destinations, stays);

  assert.equal(summaries.find((row) => row.destination?.id === 'rome')?.stay?.name, 'Hotel Roma');
});

test('editing or deleting a stay updates the dashboard summary and restores an empty destination', () => {
  const initial = [{ id: 'hotel-1', name: 'Hotel Roma', city: 'Roma', status: 'Reservado' }];
  const edited = saveCollectionItem(initial, initial[0], { name: 'Hotel Roma Atualizado', city: 'Roma', status: 'A reservar' }, 'hotel-1');

  assert.equal(getDashboardStaySummaries(destinations, edited).find((row) => row.destination?.id === 'rome')?.stay?.name, 'Hotel Roma Atualizado');

  const removed = removeCollectionItem(edited, 'hotel-1');
  const summaries = getDashboardStaySummaries(destinations, removed);

  assert.equal(summaries.find((row) => row.destination?.id === 'rome')?.stay, undefined);
  assert.equal(summaries.find((row) => row.destination?.id === 'rome')?.destination?.city, 'Roma');
});

test('a stay outside the exact destination list remains visible instead of disappearing', () => {
  const stay = { id: 'hotel-2', name: 'Casa em Florença', city: 'Florença', status: 'A reservar' };
  const summaries = getDashboardStaySummaries(destinations, [stay]);

  assert.equal(summaries[0].stay?.name, 'Casa em Florença');
  assert.equal(summaries[0].destination, null);
});

test('empty collections keep the dashboard without invented stays', () => {
  assert.deepEqual(getDashboardStaySummaries(destinations, []), [
    { id: 'stay-london', stay: undefined, destination: destinations[0] },
    { id: 'stay-rome', stay: undefined, destination: destinations[1] },
  ]);
  assert.deepEqual(removeCollectionItem([], 'missing'), []);
});
