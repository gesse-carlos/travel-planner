import { describe, expect, it } from 'vitest';
import {
  getDashboardStaySummaries,
  removeCollectionItem,
  saveCollectionItem,
} from './dashboard.js';

const destinations = [
  { id: 'london', name: 'Londres', city: 'Londres', type: 'destination' },
  { id: 'rome', name: 'Roma', city: 'Roma', type: 'destination' },
];

describe('resumos da visão geral', () => {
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

  it('AC-HOSPEDAGEM-03: só associa cidade homônima quando o país também corresponde', () => {
    const london = { ...destinations[0], country: 'Reino Unido' };
    const english = { id: 'english', city: 'Londres', country: 'Inglaterra' };
    const canadian = { id: 'canadian', city: 'Londres', country: 'Canadá' };
    const summaries = getDashboardStaySummaries([london], [canadian, english]);
    expect(summaries.find((row) => row.destination)?.stay).toBe(english);
    expect(summaries.find((row) => row.stay === canadian)?.destination).toBeNull();
  });

  it('AC-VISAO-01: empty collections keep the dashboard without invented stays', () => {
    expect(getDashboardStaySummaries(destinations, [])).toEqual([
      { id: 'stay-london', stay: undefined, destination: destinations[0] },
      { id: 'stay-rome', stay: undefined, destination: destinations[1] },
    ]);
    expect(removeCollectionItem([], 'missing')).toEqual([]);
  });
});
