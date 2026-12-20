export const normalizeStops = (stops, fallback = []) => {
  if (!Array.isArray(stops)) return fallback;
  return stops.filter((stop) => stop !== null && typeof stop === 'object' && !Array.isArray(stop));
};

const isOutboundFlight = (stop) => stop.type === 'flight'
  && /\b(?:ida|outbound|departure|depart)\b/i.test(`${stop.name || ''} ${stop.city || ''}`);
const isReturnFlight = (stop) => stop.type === 'flight'
  && /\b(?:volta|retorno|return|back)\b/i.test(`${stop.name || ''} ${stop.city || ''}`);

export const insertStopBeforeReturn = (stops, newStop) => {
  const currentStops = normalizeStops(stops);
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
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + count);
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}-${String(result.getDate()).padStart(2, '0')}`;
};

const isDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime())
    && `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` === value;
};
const stageDays = (stop) => Math.max(1, Number(stop.days) || 1);
export const isValidStopDateRange = (startDate, endDate) =>
  isDate(startDate) && isDate(endDate) && startDate <= endDate;

export const getStopDateRanges = (stops, tripStartDate) => {
  const sequence = normalizeStops(stops);
  const flights = sequence.filter((stop) => stop.type === 'flight');
  const outboundIndex = sequence.findIndex((stop) =>
    stop.type === 'flight'
    && (isOutboundFlight(stop) || (flights.length === 1 && !isReturnFlight(stop)))
    && !isValidStopDateRange(stop.startDate, stop.endDate)
  );
  if (outboundIndex > 0) sequence.unshift(...sequence.splice(outboundIndex, 1));
  let previous = null;
  return sequence.map((stop, index) => {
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
    return range;
  });
};

export const sortStopsByDate = (stops) => [...stops].sort((first, second) =>
  first.startDate.localeCompare(second.startDate) || first.orderIndex - second.orderIndex,
);
