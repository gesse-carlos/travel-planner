import { describe, expect, it } from 'vitest';
import { getTripSwitchBlockReason, selectActiveTrip } from './tripManagement.js';

describe('gestão de viagens compartilhadas', () => {
  it('AC-GESTAO-01: an empty access list has no active selection', () => {
    expect(selectActiveTrip([], 'missing')).toBeNull();
  });

  it('AC-GESTAO-02: keeps the requested accessible trip or falls back to the first', () => {
    const trips = [{ id: 'one' }, { id: 'two' }];

    expect(selectActiveTrip(trips, 'two')).toBe(trips[1]);
    expect(selectActiveTrip(trips, 'missing')).toBe(trips[0]);
  });

  it('AC-GESTAO-02: blocks switching until pending writes and conflicts are resolved', () => {
    expect(getTripSwitchBlockReason({ dirty: true })).toMatch(/sincronização/);
    expect(getTripSwitchBlockReason({ writePending: true })).toMatch(/gravação/);
    expect(getTripSwitchBlockReason({ conflict: true })).toMatch(/conflito/);
    expect(getTripSwitchBlockReason({})).toBe('');
  });
});
