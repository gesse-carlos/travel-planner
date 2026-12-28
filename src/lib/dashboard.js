import { sameCity } from '../data/countries.js';
import { getBudgetSummary } from './budget.js';
import { deriveSchedule } from './schedule.js';

export const findStayForDestination = (destination, stays) =>
  stays.find((stay) => {
    return [destination.city, destination.name].some((place) => sameCity(place, stay.city));
  });

export const getDashboardStaySummaries = (destinationStops, stays, limit = 6) => {
  const destinations = Array.isArray(destinationStops) ? destinationStops : [];
  const records = Array.isArray(stays) ? stays : [];
  const matchedStayIds = new Set();
  const rows = [];

  for (const destination of destinations) {
    const stay = findStayForDestination(destination, records);
    if (stay) matchedStayIds.add(stay.id);
    rows.push({
      id: `stay-${destination.id}`,
      stay,
      destination,
    });
  }

  for (const stay of records) {
    if (!matchedStayIds.has(stay.id)) {
      rows.unshift({
        id: `stay-${stay.id}`,
        stay,
        destination: null,
      });
    }
  }

  return rows.slice(0, limit);
};

const getUpcomingItems = (state = {}, tripEnd, limit = 5) => [
  ...(state.activities || []).filter((item) => item.date && item.date >= state.trip?.startDate && item.date <= tripEnd)
    .map((item) => ({ ...item, kind: 'Atividade', icon: 'pin' })),
  ...(state.reservations || []).filter((item) => item.date && item.date >= state.trip?.startDate && item.date <= tripEnd)
    .map((item) => ({ ...item, kind: item.type || 'Reserva', icon: 'ticket' })),
  ...(state.transports || []).filter((item) => item.date && item.date >= state.trip?.startDate && item.date <= tripEnd)
    .map((item) => ({ ...item, name: `${item.from} → ${item.to}`, kind: item.mode || 'Transporte', icon: 'train' })),
].sort((first, second) => first.date.localeCompare(second.date) || (first.time || '').localeCompare(second.time || ''))
  .slice(0, limit);

export const getDashboardSummary = (state = {}) => {
  const schedule = deriveSchedule(state);
  const destinationStops = schedule.stopDates.filter((stop) => stop.type !== 'flight');
  const budget = getBudgetSummary(state);

  return {
    schedule,
    destinationStops,
    budget,
    upcoming: getUpcomingItems(state, schedule.tripEnd),
    pendingPrep: (state.prepTasks || []).filter((task) => !task.done).length,
    pendingBookings: (state.stays || []).filter((stay) => stay.status !== 'Reservado').length
      + (state.reservations || []).filter((item) => item.status !== 'Reservado').length,
    staySummaries: getDashboardStaySummaries(
      destinationStops.filter((stop) => stop.type !== 'day-trip'),
      state.stays,
    ),
  };
};

export const saveCollectionItem = (items, existingItem, values, id) => {
  const collection = Array.isArray(items) ? items : [];
  if (existingItem) {
    return collection.map((item) => item.id === id ? { ...item, ...values } : item);
  }
  return [...collection, { ...values, id }];
};

export const removeCollectionItem = (items, id) =>
  (Array.isArray(items) ? items : []).filter((item) => item.id !== id);
