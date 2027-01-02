import { describe, expect, it } from 'vitest';
import { getNightCoverage, getTripDurationSummary, getStopNightRange, stopNights, tripNights } from './stops.js';

describe('domínio de noites do cronograma', () => {
  it('CRON-03 / AC-VISAO-01: calcula dias civis e noites sem depender de horas locais', () => {
    expect(getTripDurationSummary('2027-06-10', '2027-06-19')).toEqual({ days: 10, nights: 9 });
    expect(getTripDurationSummary('2027-02-28', '2028-02-29')).toEqual({ days: 367, nights: 366 });
    expect(tripNights('2027-06-10', '2027-06-10')).toBe(0);
  });

  it('CRON-04: calcula Paris/Zuriqu/Roma como 3 + 2 + 4 diárias sem duplicar a noite de troca', () => {
    const stops = [
      { id: 'paris', name: 'Paris', startDate: '2027-06-10', endDate: '2027-06-13', checkOut: '2027-06-13', days: 3, type: 'destination' },
      { id: 'zurich', name: 'Zurique', startDate: '2027-06-13', endDate: '2027-06-15', checkOut: '2027-06-15', days: 2, type: 'destination' },
      { id: 'rome', name: 'Roma', startDate: '2027-06-15', endDate: '2027-06-19', checkOut: '2027-06-19', days: 4, type: 'destination' },
    ];
    expect(stops.map(stopNights)).toEqual([3, 2, 4]);
    expect(getStopNightRange(stops[0])).toEqual({ start: '2027-06-10', end: '2027-06-12' });
    const coverage = getNightCoverage({ stops, tripStartDate: '2027-06-10', tripEndDate: '2027-06-19' });
    expect(coverage.allocatedNights).toBe(9);
    expect(coverage.overlaps).toEqual([]);
    expect(coverage.gaps).toEqual([]);
  });

  it('CRON-04: identifica sobreposição, lacuna e noite explícita em trânsito', () => {
    const coverage = getNightCoverage({
      tripStartDate: '2028-02-28',
      tripEndDate: '2028-03-03',
      stops: [
        { id: 'a', name: 'A', startDate: '2028-02-28', checkOut: '2028-03-02', endDate: '2028-03-02', type: 'destination' },
        { id: 'flight', name: 'Voo noturno', type: 'flight', transitNights: ['2028-03-01'] },
      ],
    });
    expect(coverage.overlaps.map((item) => item.date)).toEqual(['2028-03-01']);
    expect(coverage.gaps).toEqual(['2028-03-02']);
  });
});
