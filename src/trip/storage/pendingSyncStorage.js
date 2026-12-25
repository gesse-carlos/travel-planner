import { LEGACY_PENDING_SYNC_KEY, pendingSyncKey } from './storageKeys.js';

export function readPendingSync(userId, tripId) {
  const raw = localStorage.getItem(pendingSyncKey(userId, tripId));
  if (raw === null) return null;
  const pending = JSON.parse(raw);
  if (pending?.userId !== userId || pending.tripId !== tripId || !pending.state?.trip) {
    throw new Error('Não foi possível identificar a cópia pendente desta viagem. O conteúdo foi preservado.');
  }
  return pending;
}

export function writePendingSync(userId, tripId, pending) {
  localStorage.setItem(pendingSyncKey(userId, tripId), JSON.stringify({ ...pending, userId, tripId }));
}

export function removePendingSync(userId, tripId) {
  localStorage.removeItem(pendingSyncKey(userId, tripId));
}

// A chave v1 não identificava o autor. Permita só a exportação, nunca a sincronização automática.
export function readLegacyPendingCopy(userId, tripId) {
  try {
    const raw = localStorage.getItem(LEGACY_PENDING_SYNC_KEY);
    const pending = JSON.parse(raw);
    if (pending?.tripId === tripId && (!pending.userId || pending.userId === userId)) return raw;
  } catch { /* A cópia antiga permanece intocada mesmo se a identificação falhar. */ }
  return null;
}
