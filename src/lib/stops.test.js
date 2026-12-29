import { describe, expect, it } from 'vitest';
import { allocatedDays, getMaxAllocatedDays, getParentStopOptions, getStopCheckout, getStopDateRanges, insertStopBeforeReturn, isValidStopCheckout, isValidStopDateRange, normalizeStops, reconcileDayTrips, resizeStopAllocations, shiftStopDates, sortStopsByDate, sumAllocatedDays } from './stops.js';
import { normalizeTripState } from '../data/trip.js';

describe('etapas do cronograma', () => {
  it('AC-CRONO-08: preserva check-out explícito e calcula o legado sem alterar o estado', () => {
    const saved = { stops: [
      { id: 'london', type: 'destination', days: 3, startDate: '2027-11-27', endDate: '2027-11-29', checkOut: '2027-11-30' },
      { id: 'paris', type: 'destination', days: 4, startDate: '2027-11-30', endDate: '2027-12-03' },
    ] };
    const restored = normalizeTripState(JSON.parse(JSON.stringify(saved)));
    const ranges = getStopDateRanges(restored.stops, '2027-11-27');
    expect(ranges.map(getStopCheckout)).toEqual(['2027-11-30', '2027-12-04']);
    expect(ranges.map((stop) => stop.days)).toEqual([3, 4]);
    expect(restored.stops[1]).not.toHaveProperty('checkOut');
    expect(isValidStopCheckout('2027-11-29', '2027-11-28')).toBe(false);
    expect(isValidStopCheckout('2027-11-29', '2027-11-29')).toBe(true);
    expect(isValidStopCheckout('2027-11-29', '')).toBe(true);
  });

  it('AC-CRONO-08: desloca check-out explícito com a etapa e preserva lacunas e registros antigos', () => {
    const stops = [
      { id: 'london', type: 'destination', days: 3, startDate: '2027-11-27', endDate: '2027-11-29', checkOut: '2027-12-01' },
      { id: 'paris', type: 'destination', days: 2, startDate: '2027-11-30', endDate: '2027-12-01', checkOut: '2027-12-02' },
      { id: 'rome', type: 'destination', days: 1, startDate: '2027-12-10', endDate: '2027-12-10' },
    ];
    expect(resizeStopAllocations(stops, '2027-11-27', { london: 4 })).toMatchObject([
      { endDate: '2027-11-30', checkOut: '2027-12-02' },
      { startDate: '2027-12-01', endDate: '2027-12-02', checkOut: '2027-12-03' },
      { startDate: '2027-12-10', endDate: '2027-12-10' },
    ]);
    expect(shiftStopDates(stops, '2027-11-27', -2)).toMatchObject([
      { endDate: '2027-11-27', checkOut: '2027-11-29' },
      { startDate: '2027-11-28', checkOut: '2027-11-30' },
      { startDate: '2027-12-08' },
    ]);
    expect(stops[0].checkOut).toBe('2027-12-01');
  });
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

  it('AC-CRONO-04: adding a destination after the only outbound flight keeps the planned sequence', () => {
    const outbound = { id: 'out', type: 'flight', days: 1 };
    const destination = { id: 'uk', type: 'destination', days: 4 };

    expect(insertStopBeforeReturn([outbound], destination)).toEqual([outbound, destination]);
  });

  it('AC-CRONO-01: normalization preserves valid stages while removing empty malformed entries', () => {
    const valid = { id: 'rome', name: 'Roma', days: 4 };
    const sparse = [valid, undefined, null];
    sparse[4] = { id: 'back', type: 'flight', days: 1 };

    expect(normalizeStops(sparse)).toEqual([valid, sparse[4]]);
    expect(normalizeStops([], [valid])).toHaveLength(0);
    expect(normalizeStops(null, [valid])).toEqual([valid]);
  });

  it('AC-CRONO-04: legacy flights without dates get a single date next to their neighbouring destination', () => {
    const ranges = getStopDateRanges([
      { id: 'out', type: 'flight', days: 1 },
      { id: 'london', type: 'destination', days: 4 },
      { id: 'return', type: 'flight', days: 1 },
    ], '2027-11-26');

    expect(ranges.map(({ id, startDate, endDate }) => [id, startDate, endDate])).toEqual([
      ['out', '2027-11-26', '2027-11-26'],
      ['london', '2027-11-26', '2027-11-29'],
      ['return', '2027-11-29', '2027-11-29'],
    ]);
  });

  it('AC-CRONO-04: legacy outbound flight saved after a destination is recovered as the first stage', () => {
    const ranges = getStopDateRanges([
      { id: 'uk', name: 'Reino Unido', type: 'destination', days: 4 },
      { id: 'out', name: 'Voo de ida', type: 'flight', days: 1 },
    ], '2027-11-26');

    expect(ranges.map(({ id, startDate, endDate }) => [id, startDate, endDate])).toEqual([
      ['out', '2027-11-26', '2027-11-26'],
      ['uk', '2027-11-26', '2027-11-29'],
    ]);
  });

  it('AC-CRONO-04: explicit dates are preserved and displayed chronologically with saved order as tie-breaker', () => {
    const later = { id: 'later', type: 'destination', days: 2, startDate: '2027-12-01', endDate: '2027-12-02' };
    const sameDayFirst = { id: 'same-first', type: 'flight', days: 1, startDate: '2027-11-26', endDate: '2027-11-27' };
    const sameDaySecond = { id: 'same-second', type: 'destination', days: 1, startDate: '2027-11-26', endDate: '2027-11-26' };
    const ranges = getStopDateRanges([later, sameDayFirst, sameDaySecond], '2027-11-26');

    expect(ranges[0]).toMatchObject({ id: 'later', startDate: '2027-12-01', endDate: '2027-12-02' });
    expect(sortStopsByDate(ranges).map((stop) => stop.id)).toEqual(['same-first', 'same-second', 'later']);
  });

  it('AC-CRONO-04: date ranges reject missing or reversed dates', () => {
    expect(isValidStopDateRange('2027-11-26', '2027-11-27')).toBe(true);
    expect(isValidStopDateRange('2027-11-27', '2027-11-26')).toBe(false);
    expect(isValidStopDateRange('', '2027-11-26')).toBe(false);
    expect(isValidStopDateRange('2027-02-31', '2027-03-01')).toBe(false);
  });

  it('AC-CRONO-05: allocation changes resize the stage and shift only its consecutive successors', () => {
    const stages = [
      { id: 'london', type: 'destination', days: 4, startDate: '2027-11-26', endDate: '2027-11-29' },
      { id: 'france', type: 'destination', days: 3, startDate: '2027-11-30', endDate: '2027-12-02' },
      { id: 'rome', type: 'destination', days: 2, startDate: '2027-12-10', endDate: '2027-12-11' },
    ];

    const increased = resizeStopAllocations(stages, '2027-11-26', { london: 5 });

    expect(increased).not.toBe(stages);
    expect(stages[0].endDate).toBe('2027-11-29');
    expect(increased).toMatchObject([
      { id: 'london', days: 5, endDate: '2027-11-30' },
      { id: 'france', startDate: '2027-12-01', endDate: '2027-12-03' },
      { id: 'rome', startDate: '2027-12-10', endDate: '2027-12-11' },
    ]);
  });

  it('AC-CRONO-05: resizing a destination does not change flights days and keeps their duration', () => {
    const stages = [
      { id: 'out', type: 'flight', days: 1, startDate: '2027-11-25', endDate: '2027-11-26' },
      { id: 'london', type: 'destination', days: 4, startDate: '2027-11-26', endDate: '2027-11-29' },
      { id: 'train', type: 'flight', days: 1, startDate: '2027-11-29', endDate: '2027-11-30' },
      { id: 'france', type: 'destination', days: 3, startDate: '2027-11-30', endDate: '2027-12-02' },
      { id: 'back', type: 'flight', days: 1, startDate: '2027-12-02', endDate: '2027-12-03' },
    ];
    const result = resizeStopAllocations(stages, '2027-11-26', { london: 5 });
    const dates = (id) => { const stop = result.find((item) => item.id === id); return [stop.startDate, stop.endDate]; };

    expect(dates('out')).toEqual(['2027-11-25', '2027-11-26']);
    expect(dates('london')).toEqual(['2027-11-26', '2027-11-30']);
    expect(dates('train')).toEqual(['2027-11-30', '2027-12-01']);
    expect(dates('france')).toEqual(['2027-12-01', '2027-12-03']);
    expect(dates('back')).toEqual(['2027-12-03', '2027-12-04']);
    expect(result.filter((stop) => stop.type === 'flight').map((stop) => stop.days)).toEqual([1, 1, 1]);
  });

  it('AC-CRONO-11: bate-volta não consome dias da distribuição', () => {
    const stops = [
      { id: 'out', type: 'flight', days: 1 },
      { id: 'florence', type: 'destination', days: 3 },
      { id: 'pisa', type: 'day-trip', days: 1, parentStopId: 'florence' },
      { id: 'legacy', type: 'day-trip', days: 1 },
      { id: 'back', type: 'flight', days: 1 },
    ];
    expect(allocatedDays(stops[2])).toBe(0);
    expect(allocatedDays(stops[1])).toBe(3);
    expect(sumAllocatedDays(stops)).toBe(3);
    expect(sumAllocatedDays(undefined)).toBe(0);
  });

  it('AC-CRONO-12: voo/transporte não consome dias, mesmo em dados antigos com days', () => {
    const stops = [
      { id: 'out', type: 'flight', days: 1 },
      { id: 'london', type: 'destination', days: 4 },
      { id: 'train', type: 'flight', days: 3 },
      { id: 'rome', days: 2 },
      { id: 'back', type: 'flight', days: 1 },
    ];
    expect(stops.filter((stop) => stop.type === 'flight').map(allocatedDays)).toEqual([0, 0, 0]);
    expect(sumAllocatedDays(stops)).toBe(6);
  });

  it('AC-CRONO-12: datas explícitas de voo (partida e chegada) são preservadas e não deslocam destinos', () => {
    const ranges = getStopDateRanges([
      { id: 'out', type: 'flight', startDate: '2027-11-25', endDate: '2027-11-26' },
      { id: 'london', type: 'destination', days: 3 },
      { id: 'back', type: 'flight', startDate: '2027-11-28', endDate: '2027-11-29' },
    ], '2027-11-26');
    expect(ranges.map(({ id, startDate, endDate }) => [id, startDate, endDate])).toEqual([
      ['out', '2027-11-25', '2027-11-26'],
      ['london', '2027-11-26', '2027-11-28'],
      ['back', '2027-11-28', '2027-11-29'],
    ]);
  });

  it('AC-CRONO-12: mover a data inicial da viagem desloca também as datas dos voos', () => {
    const stages = [
      { id: 'out', type: 'flight', startDate: '2027-11-25', endDate: '2027-11-26' },
      { id: 'london', type: 'destination', days: 3, startDate: '2027-11-26', endDate: '2027-11-28' },
    ];
    expect(shiftStopDates(stages, '2027-11-26', 2)).toMatchObject([
      { startDate: '2027-11-27', endDate: '2027-11-28' },
      { startDate: '2027-11-28', endDate: '2027-11-30' },
    ]);
  });

  it('AC-CRONO-11: etapas possíveis para um bate-volta são apenas destinos', () => {
    const stops = [
      { id: 'out', type: 'flight' },
      { id: 'florence', type: 'destination' },
      { id: 'rome', type: 'destination' },
      { id: 'legacy' },
      { id: 'pisa', type: 'day-trip' },
    ];
    expect(getParentStopOptions(stops, 'rome').map((stop) => stop.id)).toEqual(['florence', 'legacy']);
  });

  it('AC-CRONO-11: bate-volta não empurra etapas seguintes ao crescer a etapa-pai', () => {
    const stages = [
      { id: 'base', type: 'destination', days: 2, startDate: '2027-11-26', endDate: '2027-11-27' },
      { id: 'visit', type: 'day-trip', days: 1, parentStopId: 'base', startDate: '2027-11-27', endDate: '2027-11-27' },
      { id: 'next', type: 'destination', days: 1, startDate: '2027-11-28', endDate: '2027-11-28' },
    ];
    const result = resizeStopAllocations(stages, '2027-11-26', { base: 3 });
    expect(result.find((stop) => stop.id === 'base')).toMatchObject({ endDate: '2027-11-28' });
    expect(result.find((stop) => stop.id === 'visit')).toMatchObject({ days: 1, startDate: '2027-11-27', endDate: '2027-11-27' });
    expect(result.find((stop) => stop.id === 'next')).toMatchObject({ startDate: '2027-11-29', endDate: '2027-11-29' });
  });

  it('AC-CRONO-11: bate-volta acompanha o início da etapa-pai e permanece dentro dela', () => {
    const stages = [
      { id: 'first', type: 'destination', days: 1, startDate: '2027-11-26', endDate: '2027-11-26' },
      { id: 'base', type: 'destination', days: 3, startDate: '2027-11-27', endDate: '2027-11-29' },
      { id: 'visit', type: 'day-trip', days: 1, parentStopId: 'base', startDate: '2027-11-28', endDate: '2027-11-28' },
    ];
    const grown = resizeStopAllocations(stages, '2027-11-26', { first: 2 });
    expect(grown.find((stop) => stop.id === 'base')).toMatchObject({ startDate: '2027-11-28', endDate: '2027-11-30' });
    expect(grown.find((stop) => stop.id === 'visit')).toMatchObject({ startDate: '2027-11-29', endDate: '2027-11-29' });
    const shrunk = resizeStopAllocations(stages, '2027-11-26', { base: 1 });
    expect(shrunk.find((stop) => stop.id === 'visit')).toMatchObject({ startDate: '2027-11-27', endDate: '2027-11-27' });
  });

  it('AC-CRONO-11 R09: edição da etapa-pai desloca a visita pela mesma diferença e limita seu intervalo', () => {
    const original = [
      { id: 'rome', type: 'destination', days: 3, startDate: '2027-01-01', endDate: '2027-01-03' },
      { id: 'pisa', type: 'day-trip', days: 1, parentStopId: 'rome', startDate: '2027-01-02', endDate: '2027-01-02' },
    ];
    const moved = original.map((stop) => stop.id === 'rome'
      ? { ...stop, startDate: '2027-01-05', endDate: '2027-01-07' } : stop);
    expect(reconcileDayTrips(original, moved, '2027-01-01')).toMatchObject([
      { id: 'rome', startDate: '2027-01-05', endDate: '2027-01-07' },
      { id: 'pisa', startDate: '2027-01-06', endDate: '2027-01-06' },
    ]);

    const shortened = original.map((stop) => stop.id === 'rome'
      ? { ...stop, endDate: '2027-01-01' } : { ...stop, startDate: '2027-01-03', endDate: '2027-01-03' });
    expect(reconcileDayTrips(original, shortened, '2027-01-01').find((stop) => stop.id === 'pisa'))
      .toMatchObject({ startDate: '2027-01-01', endDate: '2027-01-01' });
  });

  it('AC-CRONO-11: preserva bate-volta legado e solta o vínculo quando a etapa-pai deixa de ser destino', () => {
    const legacy = [{ id: 'pisa', type: 'day-trip', days: 1, startDate: '2027-01-02', endDate: '2027-01-02' }];
    expect(reconcileDayTrips(legacy, legacy, '2027-01-01')).toEqual(legacy);
    const original = [
      { id: 'rome', type: 'destination', days: 3, startDate: '2027-01-01', endDate: '2027-01-03' },
      { id: 'pisa', type: 'day-trip', days: 1, parentStopId: 'rome', startDate: '2027-01-02', endDate: '2027-01-02' },
    ];
    const flight = original.map((stop) => stop.id === 'rome' ? { ...stop, type: 'flight' } : stop);
    expect(reconcileDayTrips(original, flight, '2027-01-01').find((stop) => stop.id === 'pisa')).not.toHaveProperty('parentStopId');
  });

  it('AC-CRONO-11: dados antigos sem etapa-pai ou datas continuam válidos', () => {
    const saved = { stops: [
      { id: 'florence', type: 'destination', days: 3, startDate: '2027-11-26', endDate: '2027-11-28' },
      { id: 'pisa', type: 'day-trip', days: 1 },
      { id: 'rome', type: 'destination', days: 2 },
    ] };
    const ranges = getStopDateRanges(normalizeTripState(JSON.parse(JSON.stringify(saved))).stops, '2027-11-26');
    expect(ranges.find((stop) => stop.id === 'pisa')).toMatchObject({ startDate: '2027-11-26', endDate: '2027-11-26' });
    expect(ranges.find((stop) => stop.id === 'rome')).toMatchObject({ startDate: '2027-11-29', endDate: '2027-11-30' });
  });

  it('AC-CRONO-06: bate-volta com datas próprias mantém a mesma data de ida e retorno', () => {
    const stages = [
      { id: 'base', type: 'destination', days: 2, startDate: '2027-11-26', endDate: '2027-11-27' },
      { id: 'visit', type: 'day-trip', days: 1, parentStopId: 'base', startDate: '2027-11-27', endDate: '2027-11-27' },
    ];
    expect(shiftStopDates(stages, '2027-11-26', 2)).toMatchObject([
      { startDate: '2027-11-28', endDate: '2027-11-29' },
      { startDate: '2027-11-29', endDate: '2027-11-29' },
    ]);
  });
});
