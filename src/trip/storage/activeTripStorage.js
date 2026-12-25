import { activeTripKey, LEGACY_ACTIVE_TRIP_KEY } from './storageKeys.js';

export function readActiveTrip(userId, accessibleTrips = []) {
  const active = localStorage.getItem(activeTripKey(userId));
  if (active) return active;
  const legacy = localStorage.getItem(LEGACY_ACTIVE_TRIP_KEY);
  return accessibleTrips.some((trip) => trip.id === legacy) ? legacy : null;
}

export function writeActiveTrip(userId, tripId) {
  localStorage.setItem(activeTripKey(userId), tripId);
}

export function removeActiveTrip(userId) {
  localStorage.removeItem(activeTripKey(userId));
}
