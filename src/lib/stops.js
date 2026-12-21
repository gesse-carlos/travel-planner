export const normalizeStops = (stops, fallback = []) => {
  if (!Array.isArray(stops)) return fallback;
  return stops.filter((stop) => stop !== null && typeof stop === 'object' && !Array.isArray(stop));
};

export const isDayTrip = (stop) => stop?.type === 'day-trip';

// Um bate-volta acontece dentro dos dias de outra etapa: não consome a distribuição da viagem.
export const allocatedDays = (stop) => (isDayTrip(stop) ? 0 : Number(stop?.days) || 0);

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

export const addCalendarDays = (date, count) => {
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + count));
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, '0')}-${String(result.getUTCDate()).padStart(2, '0')}`;
};

const isDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return !Number.isNaN(date.getTime())
    && `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}` === value;
};
const stageDays = (stop) => Math.max(1, Number(stop.days) || 1);
const dayOffset = (first, last) => {
  const [firstYear, firstMonth, firstDay] = first.split('-').map(Number);
  const [lastYear, lastMonth, lastDay] = last.split('-').map(Number);
  return (Date.UTC(lastYear, lastMonth - 1, lastDay) - Date.UTC(firstYear, firstMonth - 1, firstDay)) / 86400000;
};
const nextStageStart = (stop, nextStop) => addCalendarDays(
  stop.endDate,
  stop.type === 'flight' || nextStop.type === 'flight' ? 0 : 1,
);
const isContiguous = (stop, nextStop) => nextStop.startDate === nextStageStart(stop, nextStop);
const endDateForAllocation = (startDate, days, type) =>
  addCalendarDays(startDate, type === 'flight' ? days : days - 1);

export const isValidStopDateRange = (startDate, endDate) =>
  isDate(startDate) && isDate(endDate) && startDate <= endDate;

export const isValidStopCheckout = (endDate, checkOut) =>
  !checkOut || isValidStopDateRange(endDate, checkOut);

export const getStopCheckout = (stop) => stop.checkOut || (stop.end ? addCalendarDays(stop.end, 1) : '');

export const getMaxAllocatedDays = (startDate, endDate, type) => {
  if (!isValidStopDateRange(startDate, endDate)) return 0;
  return Math.max(1, dayOffset(startDate, endDate) + (type === 'flight' ? 0 : 1));
};

export const resizeStopAllocations = (stops, tripStartDate, allocations) => {
  const ranges = sortStopsByDate(getStopDateRanges(stops, tripStartDate));
  const updated = new Map();
  const newRanges = new Map();
  let shiftedEndBy = 0;
  let previous = null;

  ranges.filter((range) => !isDayTrip(range)).forEach((range) => {
    if (previous && !isContiguous(previous, range)) shiftedEndBy = 0;

    const changed = Object.prototype.hasOwnProperty.call(allocations, range.id);
    const days = changed ? allocations[range.id] : stageDays(range);
    const startDate = addCalendarDays(range.startDate, shiftedEndBy);
    const endDate = changed
      ? endDateForAllocation(startDate, days, range.type)
      : addCalendarDays(range.endDate, shiftedEndBy);
    const endShift = dayOffset(range.endDate, endDate);
    const original = stops.find((stop) => stop.id === range.id);

    newRanges.set(range.id, { startDate, endDate });
    updated.set(range.id, {
      ...original,
      ...(changed ? { days } : {}),
      ...(original.type !== 'flight' && original.checkOut && isValidStopCheckout(range.endDate, original.checkOut)
        ? { checkOut: addCalendarDays(original.checkOut, endShift) } : {}),
      ...(changed || startDate !== range.startDate || endDate !== range.endDate
        ? { startDate, endDate }
        : {}),
    });
    shiftedEndBy = endShift;
    previous = range;
  });

  // Bate-voltas não ocupam sequência: acompanham o início da etapa à qual pertencem.
  ranges.filter(isDayTrip).forEach((range) => {
    const parentOld = ranges.find((item) => item.id === range.parentStopId && !isDayTrip(item));
    const parentNew = parentOld && newRanges.get(parentOld.id);
    if (!parentNew) return;
    const shift = dayOffset(parentOld.startDate, parentNew.startDate);
    let date = addCalendarDays(range.startDate, shift);
    if (date < parentNew.startDate) date = parentNew.startDate;
    if (date > parentNew.endDate) date = parentNew.endDate;
    if (date === range.startDate && date === range.endDate) return;
    updated.set(range.id, { ...stops.find((stop) => stop.id === range.id), startDate: date, endDate: date });
  });

  return stops.map((stop) => updated.get(stop.id) || stop);
};

export const shiftStopDates = (stops, tripStartDate, days) => {
  if (!days) return stops;
  const ranges = getStopDateRanges(stops, tripStartDate);
  const shifted = new Map(ranges.map((range) => [range.id, {
    ...stops.find((stop) => stop.id === range.id),
    startDate: addCalendarDays(range.startDate, days),
    endDate: addCalendarDays(range.endDate, days),
    ...(range.type !== 'flight' && range.type !== 'day-trip' && range.checkOut && isValidStopCheckout(range.endDate, range.checkOut)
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
    if (isDayTrip(stop)) return;
    const days = stageDays(stop);
    const startDate = isValidStopDateRange(stop.startDate, stop.endDate)
      ? stop.startDate
      : previous
        ? addCalendarDays(previous.endDate, previous.type === 'flight' || stop.type === 'flight' ? 0 : 1)
        : tripStartDate;
    const endDate = isValidStopDateRange(stop.startDate, stop.endDate)
      ? stop.endDate
      : addCalendarDays(startDate, stop.type === 'flight' ? days : days - 1);
    const range = { ...stop, startDate, endDate, start: startDate, end: endDate, orderIndex: index };
    previous = range;
    ranges[index] = range;
  });
  // Bate-volta não participa da cadeia de datas: sem datas válidas, herda as da etapa-pai
  // (ou da etapa anterior em dados antigos sem pai).
  sequence.forEach((stop, index) => {
    if (!isDayTrip(stop)) return;
    const parent = ranges.find((range) => range && range.id === stop.parentStopId);
    const preceding = ranges.slice(0, index).reverse().find(Boolean) || ranges.find(Boolean);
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
