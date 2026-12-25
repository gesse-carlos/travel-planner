export const LOCAL_TRIP_KEY = 'rota-trip-planner-v1';
export const LEGACY_ACTIVE_TRIP_KEY = 'rota-trip-planner-active-trip-v1';
export const LEGACY_PENDING_SYNC_KEY = 'rota-trip-planner-pending-sync-v1';

function keyPart(id) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Identificador ausente no armazenamento da viagem.');
  return encodeURIComponent(id);
}

export const activeTripKey = (userId) => `rota-trip-planner-active-trip-v2:${keyPart(userId)}`;
export const pendingSyncKey = (userId, tripId) => `rota-trip-planner-pending-sync-v2:${keyPart(userId)}:${keyPart(tripId)}`;
