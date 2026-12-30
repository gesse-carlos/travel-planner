import { addDays as addCalendarDays, dayOffset } from './format.js';

export { addCalendarDays };

export const normalizeStops = (stops, fallback = []) => {
  if (!Array.isArray(stops)) return fallback;
  return stops.filter((stop) => stop !== null && typeof stop === 'object' && !Array.isArray(stop));
};

export const isDayTrip = (stop) => stop?.type === 'day-trip';

export const isFlight = (stop) => stop?.type === 'flight';

// Um bate-volta acontece dentro dos dias de outra etapa e um voo/transporte só tem data de
// partida e de chegada: nenhum dos dois consome a distribuição de dias da viagem.
export const allocatedDays = (stop) => (isDayTrip(stop) || isFlight(stop) ? 0 : Number(stop?.days) || 0);

// Etapas que formam a sequência contínua de dias (destinos, inclusive os antigos sem tipo).
const isChainStage = (stop) => !isFlight(stop) && !isDayTrip(stop);

export const sumAllocatedDays = (stops) =>
  normalizeStops(stops).reduce((sum, stop) => sum + allocatedDays(stop), 0);

const isDestination = (stop) => !stop.type || stop.type === 'destination';

export const getParentStopOptions = (stops, selfId) =>
  normalizeStops(stops).filter((stop) => isDestination(stop) && stop.id !== selfId);

// Para bate-voltas antigos (sem parentStopId): destino cujo período contém a data, preferindo
// o de mesmo nome/cidade quando houver mais de um.
export const inferParentStopId = (stop, ranges) => {
  if (!isDayTrip(stop)) return '';
  if (ranges.some((range) => isDestination(range) && range.id === stop.parentStopId)) return stop.parentStopId;
  const containing = ranges.filter((range) => isDestination(range) && range.id !== stop.id
    && stop.startDate >= range.startDate && stop.startDate <= range.endDate);
  return (containing.find((range) => [range.city, range.name].includes(stop.city)) || containing[0])?.id || '';
};

const isOutboundFlight = (stop) => stop.type === 'flight'
  && /\b(?:ida|outbound|departure|depart)\b/i.test(`${stop.name || ''} ${stop.city || ''}`);
const isReturnFlight = (stop) => stop.type === 'flight'
  && /\b(?:volta|retorno|return|back)\b/i.test(`${stop.name || ''} ${stop.city || ''}`);

export const insertStopBeforeReturn = (stops, newStop) => {
  const currentStops = [...normalizeStops(stops)];
  const flights = currentStops.filter((stop) => stop.type === 'flight');
  const outboundIndex = currentStops.findIndex((stop) =>
    stop.type === 'flight' && (isOutboundFlight(stop) || (flights.length === 1 && !isReturnFlight(stop))),
  );
  if (outboundIndex > 0) currentStops.unshift(...currentStops.splice(outboundIndex, 1));
  const lastStop = currentStops[currentStops.length - 1];
  if (lastStop?.type === 'flight' && !isOutboundFlight(lastStop)
    && (currentStops.length > 1 || isReturnFlight(lastStop))) {
    return [...currentStops.slice(0, -1), newStop, lastStop];
  }
  return [...currentStops, newStop];
};

const isDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return !Number.isNaN(date.getTime())
    && `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}` === value;
};
const stageDays = (stop) => Math.max(1, Number(stop.days) || 1);
const isContiguous = (stop, nextStop) => nextStop.startDate === addCalendarDays(stop.endDate, 1);
const endDateForAllocation = (startDate, days) => addCalendarDays(startDate, days - 1);

export const isValidStopDateRange = (startDate, endDate) =>
  isDate(startDate) && isDate(endDate) && startDate <= endDate;

export const isValidStopCheckout = (endDate, checkOut) =>
  !checkOut || isValidStopDateRange(endDate, checkOut);

export const getStopCheckout = (stop) => stop.checkOut || (stop.end ? addCalendarDays(stop.end, 1) : '');

export const getMaxAllocatedDays = (startDate, endDate) => {
  if (!isValidStopDateRange(startDate, endDate)) return 0;
  return Math.max(1, dayOffset(startDate, endDate) + 1);
};

// Reconcile day trips after an edit or a redistribution. The visit keeps its
// relative day when the parent moves and is clamped to the new parent range.
// A legacy visit without a parent remains untouched; a parent that is no
// longer a destination becomes an orphan, matching the removal contract.
export const reconcileDayTrips = (previousStops, nextStops, tripStartDate) => {
  const previousRanges = getStopDateRanges(previousStops, tripStartDate);
  const nextRanges = getStopDateRanges(nextStops, tripStartDate);
  const previousById = new Map(previousRanges.map((stop) => [stop.id, stop]));
  const nextById = new Map(nextRanges.map((stop) => [stop.id, stop]));
  const updates = new Map();

  normalizeStops(nextStops).forEach((stop) => {
    if (!isDayTrip(stop) || !stop.parentStopId) return;
    const parent = nextById.get(stop.parentStopId);
    if (!parent || !isDestination(parent)) {
      const { parentStopId, ...orphan } = stop;
      updates.set(stop.id, orphan);
      return;
    }

    const previousVisit = previousById.get(stop.id);
    const previousParent = previousById.get(stop.parentStopId);
    const shift = previousVisit && previousParent
      ? dayOffset(previousParent.startDate, parent.startDate) : 0;
    const sourceDate = shift ? previousVisit?.startDate || stop.startDate : stop.startDate;
    let date = addCalendarDays(sourceDate, shift);
    if (date < parent.startDate) date = parent.startDate;
    if (date > parent.endDate) date = parent.endDate;
    if (date !== stop.startDate || date !== stop.endDate) {
      updates.set(stop.id, { ...stop, startDate: date, endDate: date });
    }
  });

  return normalizeStops(nextStops).map((stop) => updates.get(stop.id) || stop);
};

export const resizeStopAllocations = (stops, tripStartDate, allocations) => {
  const ranges = sortStopsByDate(getStopDateRanges(stops, tripStartDate));
  const updated = new Map();
  const newRanges = new Map();
  let shiftedEndBy = 0;
  let previous = null;

  ranges.filter(isChainStage).forEach((range) => {
    if (previous && !isContiguous(previous, range)) shiftedEndBy = 0;

    const changed = Object.prototype.hasOwnProperty.call(allocations, range.id);
    const days = changed ? allocations[range.id] : stageDays(range);
    const startDate = addCalendarDays(range.startDate, shiftedEndBy);
    const endDate = changed
      ? endDateForAllocation(startDate, days)
      : addCalendarDays(range.endDate, shiftedEndBy);
    const endShift = dayOffset(range.endDate, endDate);
    const original = stops.find((stop) => stop.id === range.id);

    newRanges.set(range.id, { startDate, endDate });
    updated.set(range.id, {
      ...original,
      ...(changed ? { days } : {}),
      ...(original.checkOut && isValidStopCheckout(range.endDate, original.checkOut)
        ? { checkOut: addCalendarDays(original.checkOut, endShift) } : {}),
      ...(changed || startDate !== range.startDate || endDate !== range.endDate
        ? { startDate, endDate }
        : {}),
    });
    shiftedEndBy = endShift;
    previous = range;
  });

  // Voos/transportes não ocupam sequência: acompanham o destino vizinho mantendo a duração
  // (partida no fim do destino anterior ou, na ida, chegada no início do primeiro destino).
  const stageRanges = ranges.filter(isChainStage);
  ranges.filter(isFlight).forEach((range) => {
    const before = stageRanges.filter((stage) => stage.orderIndex < range.orderIndex).pop();
    const after = stageRanges.find((stage) => stage.orderIndex > range.orderIndex);
    const shift = before
      ? dayOffset(before.endDate, newRanges.get(before.id).endDate)
      : after ? dayOffset(after.startDate, newRanges.get(after.id).startDate) : 0;
    if (!shift) return;
    updated.set(range.id, {
      ...stops.find((stop) => stop.id === range.id),
      startDate: addCalendarDays(range.startDate, shift),
      endDate: addCalendarDays(range.endDate, shift),
    });
  });

  return reconcileDayTrips(stops, stops.map((stop) => updated.get(stop.id) || stop), tripStartDate);
};

export const shiftStopDates = (stops, tripStartDate, days) => {
  if (!days) return stops;
  const ranges = getStopDateRanges(stops, tripStartDate);
  const shifted = new Map(ranges.map((range) => [range.id, {
    ...stops.find((stop) => stop.id === range.id),
    startDate: addCalendarDays(range.startDate, days),
    endDate: addCalendarDays(range.endDate, days),
    ...(isChainStage(range) && range.checkOut && isValidStopCheckout(range.endDate, range.checkOut)
      ? { checkOut: addCalendarDays(range.checkOut, days) } : {}),
  }]));
  return stops.map((stop) => shifted.get(stop.id) || stop);
};

export const getStopDateRanges = (stops, tripStartDate) => {
  const sequence = [...normalizeStops(stops)];
  const flights = sequence.filter((stop) => stop.type === 'flight');
  const outboundIndex = sequence.findIndex((stop) =>
    stop.type === 'flight'
    && (isOutboundFlight(stop) || (flights.length === 1 && !isReturnFlight(stop)))
    && !isValidStopDateRange(stop.startDate, stop.endDate)
  );
  if (outboundIndex > 0) sequence.unshift(...sequence.splice(outboundIndex, 1));
  let previous = null;
  const ranges = new Array(sequence.length).fill(null);
  sequence.forEach((stop, index) => {
    if (!isChainStage(stop)) return;
    const days = stageDays(stop);
    const startDate = isValidStopDateRange(stop.startDate, stop.endDate)
      ? stop.startDate
      : previous ? addCalendarDays(previous.endDate, 1) : tripStartDate;
    const endDate = isValidStopDateRange(stop.startDate, stop.endDate)
      ? stop.endDate
      : addCalendarDays(startDate, days - 1);
    const range = { ...stop, startDate, endDate, start: startDate, end: endDate, orderIndex: index };
    previous = range;
    ranges[index] = range;
  });
  const stageBefore = (index) => ranges.slice(0, index).filter((range) => range && isChainStage(range)).pop();
  const stageAfter = (index) => ranges.slice(index + 1).find((range) => range && isChainStage(range));
  // Voo/transporte não participa da sequência nem da contagem de dias: tem partida e chegada
  // próprias. Sem datas válidas (dados antigos), parte no fim do destino anterior ou, na ida,
  // chega no início do primeiro destino.
  sequence.forEach((stop, index) => {
    if (!isFlight(stop)) return;
    const valid = isValidStopDateRange(stop.startDate, stop.endDate);
    const anchor = stageBefore(index)?.endDate || stageAfter(index)?.startDate || tripStartDate;
    const startDate = valid ? stop.startDate : anchor;
    const endDate = valid ? stop.endDate : startDate;
    ranges[index] = { ...stop, startDate, endDate, start: startDate, end: endDate, orderIndex: index };
  });
  // Bate-volta não participa da cadeia de datas: sem datas válidas, herda as da etapa-pai
  // (ou da etapa anterior em dados antigos sem pai).
  sequence.forEach((stop, index) => {
    if (!isDayTrip(stop)) return;
    const parent = ranges.find((range) => range && range.id === stop.parentStopId);
    const preceding = stageBefore(index) || ranges.find((range) => range && isChainStage(range));
    const anchor = parent || preceding;
    const valid = isValidStopDateRange(stop.startDate, stop.endDate);
    const startDate = valid ? stop.startDate : anchor ? anchor.startDate : tripStartDate;
    const endDate = valid ? stop.endDate : startDate;
    ranges[index] = { ...stop, startDate, endDate, start: startDate, end: endDate, orderIndex: index };
  });
  return ranges;
};

export const sortStopsByDate = (stops) => [...stops].sort((first, second) =>
  first.startDate.localeCompare(second.startDate) || first.orderIndex - second.orderIndex,
);
