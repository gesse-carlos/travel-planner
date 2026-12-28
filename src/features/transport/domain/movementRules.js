const normalizeLocation = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .replace(/\s+/g, ' ')
  .toLocaleLowerCase('pt-BR');

const isCoordinate = (value) => Array.isArray(value) && value.length === 2
  && value.every(Number.isFinite) && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;

export function getRoutePoints(movement) {
  const labels = [movement.from || '', ...(movement.waypoints || []), movement.to || ''];
  return labels.map((label, index) => {
    const stored = movement.routePoints?.[index];
    return { label, coordinates: stored?.label === label && isCoordinate(stored.coordinates) ? stored.coordinates : null };
  });
}

export const locationsMatch = (first, second) =>
  Boolean(normalizeLocation(first) && normalizeLocation(first) === normalizeLocation(second));

export const getStayLocation = (stay) => stay?.address || stay?.name || stay?.city || '';
export const getActivityLocation = (activity) => activity?.address || activity?.name || '';

export const getSuggestedStay = (stays = [], activity = {}) => {
  const candidates = stays.filter((stay) => locationsMatch(stay.city, activity.city));
  if (!candidates.length) return null;
  const dateMatches = candidates.find((stay) =>
    (!activity.date || !stay.checkIn || activity.date >= stay.checkIn)
    && (!activity.date || !stay.checkOut || activity.date < stay.checkOut),
  );
  return dateMatches || candidates[0];
};

export const getLocationSuggestions = (state = {}) => {
  const locations = [
    ...(state.stays || []).flatMap((stay) => [getStayLocation(stay), stay.city]),
    ...(state.activities || []).flatMap((activity) => [getActivityLocation(activity), activity.city]),
    ...(state.transports || []).flatMap((transport) => [
      transport.from, transport.to, transport.departurePoint, transport.arrivalPoint,
    ]),
    ...(state.stops || []).flatMap((stop) => [stop.city, stop.name]),
  ];
  return [...new Set(locations.map((location) => String(location || '').trim()).filter(Boolean))];
};

export const getMatchingMovements = (movements = [], from = '', to = '') => movements.filter((movement) => {
  if (from && to) return locationsMatch(movement.from, from) && locationsMatch(movement.to, to);
  const target = to || from;
  return target && (locationsMatch(movement.from, target) || locationsMatch(movement.to, target));
});

export const getMatchingMovementLegs = (movements = [], from = '', to = '') => movements.flatMap((movement) => {
  if (getMatchingMovements([movement], from, to).length) return [movement];
  if (!from || !to) return [];
  const points = [movement.from, ...(movement.waypoints || []), movement.to];
  return points.some((point, index) => locationsMatch(point, from) && locationsMatch(points[index + 1], to))
    ? [{ ...movement, isRouteSegment: true }] : [];
});

export const getPreferredMovements = (movements = []) => {
  const groups = new Map();
  movements.forEach((movement) => {
    const key = movement.routeKey || movement.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(movement);
  });
  return [...groups.values()].map((alternatives) =>
    alternatives.find((movement) => movement.preferred) || alternatives[0],
  );
};

export const getMovementTotal = (movement = {}, travelerCount = 1) => {
  const total = Number(movement.priceTotal ?? movement.price);
  if (Number.isFinite(total) && total >= 0 && String(movement.priceTotal ?? movement.price ?? '') !== '') return total;
  const perPerson = Number(movement.pricePerPerson);
  if (Number.isFinite(perPerson) && perPerson >= 0 && String(movement.pricePerPerson ?? '') !== '') {
    return perPerson * Math.max(1, travelerCount);
  }
  return 0;
};

export const getMovementBudgetValue = (movement, budgetCurrency, travelerCount = 1) => {
  if (!movement.includeInBudget || movement.linkedBudgetId) return 0;
  if (budgetCurrency !== 'BRL') return 0;
  const currency = movement.currency || 'BRL';
  if (currency === 'BRL') return getMovementTotal(movement, travelerCount);
  const budgetAmount = Number(movement.budgetAmountBrl);
  return Number.isFinite(budgetAmount) && budgetAmount >= 0 ? budgetAmount : 0;
};

export const getMovementBudgetSummary = ({ transports = [], localMovements = [] }, travelerCount) => {
  const items = [...transports, ...getPreferredMovements(localMovements)]
    .filter(item => item.includeInBudget && !item.linkedBudgetId);
  const total = items.reduce((sum, item) => sum + getMovementBudgetValue(item, 'BRL', travelerCount), 0);
  return { items, total };
};

export const buildGoogleMapsUrl = (from = '', to = '') => {
  const origin = String(from || '').trim();
  const destination = String(to || '').trim();
  if (origin && destination) {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
  }
  const query = destination || origin;
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : '';
};

export const getTransferSuggestions = (state = {}) => {
  const suggestions = [];
  (state.transports || []).forEach((transport) => {
    (state.stays || []).forEach((stay) => {
      const stayLocation = getStayLocation(stay);
      if (locationsMatch(transport.to, stay.city)
        && (!transport.date || !stay.checkIn || transport.date >= stay.checkIn)
        && (!transport.date || !stay.checkOut || transport.date < stay.checkOut)) {
        suggestions.push({
          id: `arrival-${transport.id}-${stay.id}`,
          transportId: transport.id,
          stayId: stay.id,
          type: 'arrival',
          from: transport.arrivalPoint || transport.to,
          to: stayLocation,
          pointType: transport.arrivalPointType || '',
          city: stay.city,
          country: stay.country || '',
          date: transport.date || stay.checkIn || '',
          title: `${transport.arrivalPoint || transport.to} → ${stay.name || stay.city}`,
        });
      }
      if (locationsMatch(transport.from, stay.city)
        && (!transport.date || !stay.checkIn || transport.date >= stay.checkIn)
        && (!transport.date || !stay.checkOut || transport.date <= stay.checkOut)) {
        suggestions.push({
          id: `departure-${transport.id}-${stay.id}`,
          transportId: transport.id,
          stayId: stay.id,
          type: 'departure',
          from: stayLocation,
          to: transport.departurePoint || transport.from,
          pointType: transport.departurePointType || '',
          city: stay.city,
          country: stay.country || '',
          date: transport.date || stay.checkOut || '',
          title: `${stay.name || stay.city} → ${transport.departurePoint || transport.from}`,
        });
      }
    });
  });
  return suggestions;
};

