import { readPendingSync, removePendingSync, writePendingSync } from '../storage/pendingSyncStorage.js';

// Uma outra aba pode ter gravado mesmo com o mesmo número de revisão.
export function checkPendingCopy({ userId, tripId }, stored, removing = false) {
  const current = readPendingSync(userId, tripId);
  if (!current && (!stored || removing)) return;
  if (current && stored && (stored.writeId
    ? current.writeId === stored.writeId && current.revision === stored.revision && current.baseVersion === stored.baseVersion
    : JSON.stringify(current) === JSON.stringify(stored))) return;
  throw new Error('A cópia pendente mudou em outra aba. Baixe suas alterações antes de recarregar a página.');
}

export function persistPendingCopy(scope, stored, pending) {
  checkPendingCopy(scope, stored, !pending);
  if (pending) writePendingSync(scope.userId, scope.tripId, pending);
  else removePendingSync(scope.userId, scope.tripId);
}
