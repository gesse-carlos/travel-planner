import { describe, expect, it } from 'vitest';
import {
  getDashboardSummary,
  getDashboardStaySummaries,
  removeCollectionItem,
  saveCollectionItem,
} from './dashboard.js';

const destinations = [
  { id: 'london', name: 'Londres', city: 'Londres', type: 'destination' },
  { id: 'rome', name: 'Roma', city: 'Roma', type: 'destination' },
];

describe('resumos da visão geral', () => {
  it('AC-VISAO-05, AC-VISAO-04, AC-NAV-06: composes schedule, budget and pending records from area selectors', () => {
    const summary = getDashboardSummary({
      trip: { startDate: '2027-06-01', totalDays: 3, travelers: ['traveler-1'] },
      stops: [{ id: 'london', name: 'Londres', city: 'Londres', country: 'gb', days: 3, type: 'destination' }],
      budgets: [{ id: 'budget-1', currency: 'BRL', estimated: '100', actual: '25' }],
      transports: [],
      localMovements: [],
      activities: [{ id: 'activity-1', name: 'Museu', date: '2027-06-02', time: '10:00' }],
      reservations: [{ id: 'reservation-1', name: 'Jantar', date: '2027-06-03', status: 'A reservar' }],
      stays: [{ id: 'stay-1', name: 'Hotel Londres', city: 'Londres', status: 'Reservado' }],
      prepTasks: [{ id: 'task-1', done: false }, { id: 'task-2', done: true }],
    });

    expect(summary.schedule.tripEnd).toBe('2027-06-03');
    expect(summary.budget).toMatchObject({ planned: 100, actual: 25, balance: 75 });
    expect(summary.destinationStops).toHaveLength(1);
    expect(summary.upcoming.map((item) => item.name)).toEqual(['Museu', 'Jantar']);
    expect(summary.pendingPrep).toBe(1);
    expect(summary.pendingBookings).toBe(1);
    expect(summary.staySummaries[0].stay.name).toBe('Hotel Londres');
  });

  it('AC-VISAO-01, AC-HOSPEDAGEM-01: a stay created for a destination appears in the dashboard summary immediately', () => {
    const stays = saveCollectionItem([], null, {
      name: 'Hotel Roma',
      city: 'Roma',
      status: 'A reservar',
    }, 'hotel-1');

    const summaries = getDashboardStaySummaries(destinations, stays);

    expect(summaries.find((row) => row.destination?.id === 'rome')?.stay?.name).toBe('Hotel Roma');
  });

  it('AC-VISAO-01, AC-HOSPEDAGEM-01: editing or deleting a stay updates the dashboard summary and restores an empty destination', () => {
    const initial = [{ id: 'hotel-1', name: 'Hotel Roma', city: 'Roma', status: 'Reservado' }];
    const edited = saveCollectionItem(initial, initial[0], { name: 'Hotel Roma Atualizado', city: 'Roma', status: 'A reservar' }, 'hotel-1');

    expect(getDashboardStaySummaries(destinations, edited).find((row) => row.destination?.id === 'rome')?.stay?.name).toBe('Hotel Roma Atualizado');

    const removed = removeCollectionItem(edited, 'hotel-1');
    const summaries = getDashboardStaySummaries(destinations, removed);

    expect(summaries.find((row) => row.destination?.id === 'rome')?.stay).toBeUndefined();
    expect(summaries.find((row) => row.destination?.id === 'rome')?.destination?.city).toBe('Roma');
  });

  it('AC-HOSPEDAGEM-01: a stay outside the exact destination list remains visible instead of disappearing', () => {
    const stay = { id: 'hotel-2', name: 'Casa em Florença', city: 'Florença', status: 'A reservar' };
    const summaries = getDashboardStaySummaries(destinations, [stay]);

    expect(summaries[0].stay?.name).toBe('Casa em Florença');
    expect(summaries[0].destination).toBeNull();
  });

  it('AC-VISAO-01: empty collections keep the dashboard without invented stays', () => {
    expect(getDashboardStaySummaries(destinations, [])).toEqual([
      { id: 'stay-london', stay: undefined, destination: destinations[0] },
      { id: 'stay-rome', stay: undefined, destination: destinations[1] },
    ]);
    expect(removeCollectionItem([], 'missing')).toEqual([]);
  });
});
