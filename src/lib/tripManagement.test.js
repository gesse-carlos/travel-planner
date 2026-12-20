import assert from 'node:assert/strict';
import test from 'node:test';
import { getTripSwitchBlockReason, selectActiveTrip } from './tripManagement.js';

test('empty access list has no active trip', () => {
  assert.equal(selectActiveTrip([], 'missing'), null);
});

test('trip selection keeps the requested accessible trip or falls back to the first', () => {
  const trips = [{ id: 'one' }, { id: 'two' }];

  assert.equal(selectActiveTrip(trips, 'two'), trips[1]);
  assert.equal(selectActiveTrip(trips, 'missing'), trips[0]);
});

test('switching remains blocked until pending writes and conflicts are resolved', () => {
  assert.match(getTripSwitchBlockReason({ dirty: true }), /sincronização/);
  assert.match(getTripSwitchBlockReason({ writePending: true }), /gravação/);
  assert.match(getTripSwitchBlockReason({ conflict: true }), /conflito/);
  assert.equal(getTripSwitchBlockReason({}), '');
});
