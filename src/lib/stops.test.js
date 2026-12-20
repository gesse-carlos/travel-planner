import { describe, expect, it } from 'vitest';
import { insertStopBeforeReturn, normalizeStops } from './stops.js';

describe('etapas do cronograma', () => {
  it('AC-CRONO-01: adding a stage to an empty schedule does not create an undefined entry', () => {
    const added = { id: 'new', name: 'Lisboa', days: 2, type: 'destination' };

    expect(insertStopBeforeReturn([], added)).toEqual([added]);
  });

  it('AC-CRONO-01: new stages stay before the return flight when one exists', () => {
    const outbound = { id: 'out', type: 'flight', days: 1 };
    const destination = { id: 'rome', type: 'destination', days: 4 };
    const returning = { id: 'back', type: 'flight', days: 1 };
    const added = { id: 'new', type: 'destination', days: 2 };

    expect(insertStopBeforeReturn([outbound, destination, returning], added)).toEqual([
      outbound,
      destination,
      added,
      returning,
    ]);
  });

  it('AC-CRONO-01: normalization preserves valid stages while removing empty malformed entries', () => {
    const valid = { id: 'rome', name: 'Roma', days: 4 };
    const sparse = [valid, undefined, null];
    sparse[4] = { id: 'back', type: 'flight', days: 1 };

    expect(normalizeStops(sparse)).toEqual([valid, sparse[4]]);
    expect(normalizeStops([], [valid])).toHaveLength(0);
    expect(normalizeStops(null, [valid])).toEqual([valid]);
  });
});
