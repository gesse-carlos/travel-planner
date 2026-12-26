import { normalizeTripState } from '../../data/trip.js';
import { canSend, finishSave, receiveIconVersion, receiveRemote } from '../sync/tripSync.js';

export function createTripModel(state, scope, remote = null, pending = null) {
  return {
    scope, state, remote, pending, stored: pending,
    revision: pending ? Number(pending.revision) || 1 : 0,
    confirmedRevision: 0,
    conflict: Boolean(pending && Number(pending.baseVersion) !== Number(remote.version)),
    inFlight: null,
    failed: null,
    storageError: '',
    notice: '',
  };
}

export function tripReducer(model, action) {
  // Cada abertura tem sua própria identidade, inclusive em A → B → A.
  if (action.type === 'sharedOpened') {
    const { scope, trip, pending } = action;
    return createTripModel(normalizeTripState(pending?.state || trip.state), scope, trip, pending);
  }
  if (model.scope !== action.scope) return model;
  switch (action.type) {
    case 'sharedClosed':
      return createTripModel(action.state, { kind: 'loading' });
    case 'documentEdited': {
      if (model.scope.kind === 'loading') return model;
      const state = action.update(model.state);
      if (state === model.state) return model;
      const revision = model.revision + 1;
      if (model.scope.kind === 'local') return { ...model, state, revision };
      const pending = {
        state, revision, writeId: action.writeId, savedAt: action.savedAt,
        baseVersion: model.pending ? model.pending.baseVersion : Number(model.remote.version),
      };
      return { ...model, state, revision, pending, notice: '' };
    }
    case 'backupStored':
      return { ...model, stored: action.pending, storageError: '' };
    case 'backupFailed':
      return { ...model, storageError: action.message };
    case 'saveStarted':
      if (!canSend(model) || model.pending !== action.pending) return model;
      return { ...model, inFlight: action.request };
    case 'saveFinished':
      return finishSave(model, action.request, action.result, action.error);
    case 'retryRequested':
      return { ...model, failed: null, storageError: '' };
    case 'remoteReceived':
      return receiveRemote(model, action.trip);
    case 'iconSaved':
      return receiveIconVersion(model, action.trip, action.expectedVersion);
    case 'conflictDiscarded':
      if (!model.conflict || action.remote !== model.remote || action.revision !== model.revision) return model;
      return {
        ...model, state: normalizeTripState(model.remote.state), pending: null, failed: null,
        inFlight: null, conflict: false, storageError: '', notice: 'Versão compartilhada recarregada',
      };
    default:
      return model;
  }
}
