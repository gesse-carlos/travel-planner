import { describe, expect, it } from 'vitest';
import { deriveSchedule, findScheduleStop, matchesStopLocation } from './schedule.js';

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

  it('AC-ROTEIRO-01: prefere a etapa de chegada quando intervalos de visitas se sobrepõem', () => {
    const overlapping = [
      { id: 'old', name: 'Londres', city: 'Londres', type: 'destination', startDate: '2027-11-26', endDate: '2027-11-30' },
      { id: 'arrival', name: 'Londres', city: 'Londres', type: 'destination', startDate: '2027-11-30', endDate: '2027-12-03' },
    ];
    const { stopDates } = deriveSchedule({ stops: overlapping, trip });

    expect(findScheduleStop(stopDates, '2027-11-30', (stop) => stop.city === 'Londres').id).toBe('arrival');
  });

  it('AC-CRONO-04: centraliza a ordem, o total alocado e o fim inclusivo da viagem', () => {
    const { stopDates, sumDays, balance, tripEnd } = deriveSchedule({ stops, trip });

    expect(stopDates.map((stop) => stop.id)).toEqual(['first', 'later']);
    expect(sumDays).toBe(6);
    expect(balance).toBe(4);
    expect(tripEnd).toBe('2027-12-05');
  });

  it('AC-CRONO-08 R15: cidade explícita vence país e a visita é escolhida pelo intervalo', () => {
    const visits = [
      { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', type: 'destination', startDate: '2027-01-01', endDate: '2027-01-03' },
      { id: 'milan', name: 'Milão', city: 'Milão', country: 'it', type: 'destination', startDate: '2027-01-04', endDate: '2027-01-06' },
    ];
    const explicitCity = visits.filter((stop) => matchesStopLocation(stop, { city: 'Roma', country: 'it' }));
    expect(explicitCity.map((stop) => stop.id)).toEqual(['rome']);
    expect(findScheduleStop(explicitCity, '2027-01-04', (stop) => explicitCity.includes(stop))).toBe(explicitCity[0]);
    expect(visits.filter((stop) => matchesStopLocation(stop, { country: 'it' })).map((stop) => stop.id)).toEqual(['rome', 'milan']);
  });
});
