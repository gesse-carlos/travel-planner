import assert from 'node:assert/strict';
import test from 'node:test';
import { insertStopBeforeReturn, normalizeStops } from './stops.js';

test('adding a stage to an empty schedule does not create an undefined entry', () => {
  const added = { id: 'new', name: 'Lisboa', days: 2, type: 'destination' };

  assert.deepEqual(insertStopBeforeReturn([], added), [added]);
});

test('new stages stay before the return flight when one exists', () => {
  const outbound = { id: 'out', type: 'flight', days: 1 };
  const destination = { id: 'rome', type: 'destination', days: 4 };
  const returning = { id: 'back', type: 'flight', days: 1 };
  const added = { id: 'new', type: 'destination', days: 2 };

  assert.deepEqual(insertStopBeforeReturn([outbound, destination, returning], added), [
    outbound,
    destination,
    added,
    returning,
  ]);
});

test('normalization preserves valid stages while removing empty malformed entries', () => {
  const valid = { id: 'rome', name: 'Roma', days: 4 };
  const sparse = [valid, undefined, null];
  sparse[4] = { id: 'back', type: 'flight', days: 1 };

  assert.deepEqual(normalizeStops(sparse), [valid, sparse[4]]);
  assert.equal(normalizeStops([], [valid]).length, 0);
  assert.deepEqual(normalizeStops(null, [valid]), [valid]);
});
