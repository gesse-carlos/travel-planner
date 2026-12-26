import { describe, expect, it } from 'vitest';
import { deriveSchedule, findScheduleStop } from './schedule.js';

describe('derivação do cronograma', () => {
  const trip = { startDate: '2027-11-26', totalDays: 10 };
  const stops = [
    { id: 'later', name: 'Londres', city: 'Londres', type: 'destination', days: 3, startDate: '2027-12-05', endDate: '2027-12-07' },
    { id: 'first', name: 'Londres', city: 'Londres', type: 'destination', days: 3, startDate: '2027-11-26', endDate: '2027-11-28' },
  ];

  it('AC-CRONO-08: resolve a atividade da visita correta quando a cidade se repete', () => {
    const { stopDates } = deriveSchedule({ stops, trip });
    const selected = findScheduleStop(stopDates, '2027-12-06', (stop) => stop.city === 'Londres');

    expect(selected.id).toBe('later');
  });

  it('AC-CRONO-04: centraliza a ordem, o total alocado e o fim inclusivo da viagem', () => {
    const { stopDates, sumDays, balance, tripEnd } = deriveSchedule({ stops, trip });

    expect(stopDates.map((stop) => stop.id)).toEqual(['first', 'later']);
    expect(sumDays).toBe(6);
    expect(balance).toBe(4);
    expect(tripEnd).toBe('2027-12-05');
  });
});
