import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { createEmptyTripState } from '../../data/trip.js';
import { INVALID_TRIP_DATA, validateTripDocument } from '../../data/tripValidation.js';
import { setTimeoutAsync } from '../../lib/asyncTimer.js';
import { newId } from '../../lib/format.js';
import { getTripSwitchBlockReason } from '../../lib/tripManagement.js';
import { createTripModel, tripReducer } from '../model/tripReducer.js';
import { downloadJson } from '../storage/downloadJson.js';
import { readPendingSync } from '../storage/pendingSyncStorage.js';
import { subscribeToTrip } from '../storage/realtime.js';
import { saveSharedTrip } from '../storage/sharedTrips.js';
import { checkPendingCopy, persistPendingCopy } from '../sync/pendingCopy.js';
import { canSend, saveStatus, syncState } from '../sync/tripSync.js';

function initialize(localTrip) {
  return localTrip
    ? createTripModel(localTrip.state, { kind: 'local' })
    : createTripModel(createEmptyTripState(''), { kind: 'loading' });
}

function useTripChannel(scope, isCurrentTrip, dispatch, onRecovery) {
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setError('');
    if (scope.kind !== 'shared') return undefined;
    let active = true;
    const current = () => active && isCurrentTrip();
    const unsubscribe = subscribeToTrip(scope.tripId, {
      onTrip: (trip) => {
        if (!current()) return;
        const validation = validateTripDocument(trip?.state);
        if (!validation.valid) {
          onRecovery({ status: 'invalid', source: 'shared', raw: JSON.stringify(trip.state), message: 'A viagem compartilhada contém registros inválidos. O conteúdo original foi preservado.' });
          return;
        }
        dispatch({ type: 'remoteReceived', scope, trip });
      },
      onError: (message) => { if (current()) setError(message); },
      onConnected: () => { if (current()) setError(''); },
    });
    return () => { active = false; unsubscribe(); };
  }, [scope, attempt, isCurrentTrip, dispatch, onRecovery]);
  return { error, reconnect: () => setAttempt((n) => n + 1) };
}

function useTripSave(model, isCurrentTrip, dispatch, onRecovery) {
  const { scope, pending, stored, storageError } = model;
  useLayoutEffect(() => {
    if (pending === stored || storageError || !isCurrentTrip()) return;
    try {
      persistPendingCopy(scope, stored, pending);
      dispatch({ type: 'backupStored', scope, pending });
    } catch (error) {
      dispatch({ type: 'backupFailed', scope, message: `Não foi possível atualizar a cópia pendente neste navegador. ${error.message}` });
    }
  }, [scope, pending, stored, storageError, isCurrentTrip, dispatch]);

  useEffect(() => {
    if (!canSend(model)) return undefined;
    const validation = validateTripDocument(model.state);
    if (!validation.valid) {
      onRecovery({ status: 'invalid', source: 'shared', raw: JSON.stringify(model.state), message: 'A cópia pendente contém registros inválidos. O conteúdo original foi preservado.' });
      return undefined;
    }
    let cancelled = false;
    const request = {
      revision: model.revision,
      baseVersion: Number(pending.baseVersion),
      // Compare o eco com o JSON enviado, que omite propriedades undefined.
      state: JSON.parse(JSON.stringify(model.state)),
    };
    const timer = setTimeoutAsync(async () => {
      if (cancelled || !isCurrentTrip()) return;
      try {
        checkPendingCopy(scope, stored);
      } catch (error) {
        if (error?.code === INVALID_TRIP_DATA && error.raw !== undefined) {
          onRecovery({ status: 'invalid', source: 'shared', raw: error.raw, message: 'A cópia pendente contém registros inválidos. O conteúdo original foi preservado.' });
          return;
        }
        dispatch({ type: 'backupFailed', scope, message: error.message });
        return;
      }
      dispatch({ type: 'saveStarted', scope, request, pending });
      const result = await saveSharedTrip(scope.tripId, request.baseVersion, request.state);
      if (isCurrentTrip()) dispatch({ type: 'saveFinished', scope, request, result });
    }, 500, (error) => {
      if (isCurrentTrip()) dispatch({ type: 'saveFinished', scope, request, error });
    });
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [model, isCurrentTrip, dispatch, onRecovery]);
}

export function useTripSync({ userId, isCurrentSession, localTrip, setCloudTrips, setNotice, onRecovery }) {
  const [model, dispatch] = useReducer(tripReducer, localTrip, initialize);
  const { scope, state, remote, revision, notice, failed, storageError } = model;
  const cloudVersion = Number(remote?.version || 0);
  const cloudTripId = scope.tripId || null;
  const [reviewError, setReviewError] = useState('');
  // Leituras após confirmações assíncronas consultam o último estado montado.
  const latest = useRef(model);
  const stateRef = useRef(state);
  const tripIdRef = useRef(cloudTripId);
  useLayoutEffect(() => {
    latest.current = model;
    stateRef.current = state;
    tripIdRef.current = cloudTripId;
    return () => { latest.current = null; };
  }, [model, state, cloudTripId]);

  const isCurrentTrip = useCallback(() => isCurrentSession() && latest.current?.scope === scope, [isCurrentSession, scope]);
  const openSharedTrip = useCallback((trip) => {
    if (!isCurrentSession()) return;
    let pending;
    try {
      pending = readPendingSync(userId, trip.id);
    } catch (error) {
      if (error?.code === INVALID_TRIP_DATA && error.raw !== undefined) {
        onRecovery({ status: 'invalid', source: 'shared', raw: error.raw, message: 'A cópia pendente contém registros inválidos. O conteúdo original foi preservado.' });
        return;
      }
      throw error;
    }
    const validation = validateTripDocument(trip.state);
    if (!validation.valid) {
      onRecovery({ status: 'invalid', source: 'shared', raw: JSON.stringify(trip.state), message: 'A viagem compartilhada contém registros inválidos. O conteúdo original foi preservado.' });
      return;
    }
    setReviewError('');
    dispatch({ type: 'sharedOpened', scope: { kind: 'shared', userId, tripId: trip.id }, trip, pending });
  }, [userId, isCurrentSession, onRecovery]);
  const closeSharedTrip = () => dispatch({ type: 'sharedClosed', scope, state: createEmptyTripState('') });
  const setState = (update) => {
    if (!isCurrentTrip()) return;
    dispatch({ type: 'documentEdited', scope, update, writeId: globalThis.crypto?.randomUUID?.() || newId(), savedAt: new Date().toISOString() });
  };
  const confirmIconVersion = (trip) => {
    if (!trip || trip.id !== cloudTripId || (!trip.conflict && Number(trip.version) !== cloudVersion + 1)) {
      throw new Error('Não foi possível confirmar a alteração do ícone da viagem.');
    }
    dispatch({ type: 'iconSaved', scope, trip, expectedVersion: cloudVersion });
  };

  const channel = useTripChannel(scope, isCurrentTrip, dispatch, onRecovery);
  useTripSave(model, isCurrentTrip, dispatch, onRecovery);
  useEffect(() => {
    if (!remote || !isCurrentTrip()) return;
    setCloudTrips((trips) => trips.map((trip) => trip.id === remote.id && Number(trip.version) < Number(remote.version)
      ? { ...trip, ...remote } : trip));
  }, [remote, setCloudTrips, isCurrentTrip]);
  useEffect(() => {
    if (notice && isCurrentTrip()) setNotice(notice);
  }, [notice, remote, isCurrentTrip, setNotice]);

  const hasPendingChanges = () => {
    const current = latest.current;
    return Boolean(current?.pending || current?.inFlight || current?.storageError);
  };
  const tripChangeBlockReason = () => {
    if (!isCurrentTrip()) return 'A viagem aberta mudou.';
    const current = latest.current;
    const reason = getTripSwitchBlockReason({
      dirty: Boolean(current.pending),
      writePending: Boolean(current.inFlight),
      conflict: current.conflict,
    });
    if (reason) return reason;
    try {
      return cloudTripId && readPendingSync(userId, cloudTripId)
        ? 'Há uma cópia local de alterações ainda pendente. Sincronize ou resolva o conflito antes de trocar de viagem.'
        : '';
    } catch {
      return 'Não foi possível verificar a cópia pendente desta viagem. Recarregue e resolva a sincronização antes de trocar.';
    }
  };

  const reloadSharedTrip = async (confirm) => {
    if (!model.conflict) return;
    if (!await confirm({
      title: 'Recarregar versão compartilhada', confirmLabel: 'Recarregar',
      message: `Recarregar a versão compartilhada ${cloudVersion}? As alterações locais ainda não sincronizadas serão substituídas. Baixe uma cópia antes se quiser preservá-las.`,
    })) return;
    if (!isCurrentTrip()) return;
    if (latest.current.remote !== remote || latest.current.revision !== revision) {
      setReviewError('Os dados mudaram. Revise o conflito antes de recarregar.');
      return;
    }
    setReviewError('');
    dispatch({ type: 'conflictDiscarded', scope, remote, revision });
  };
  const downloadConflictCopy = () => downloadJson(JSON.stringify(state, null, 2), 'copia-local-viagem.json');
  const retrySync = () => {
    setReviewError('');
    if (channel.error) channel.reconnect();
    dispatch({ type: 'retryRequested', scope });
  };
  return {
    state, setState, stateRef, tripIdRef, cloudTripId, cloudVersion, openSharedTrip, closeSharedTrip,
    syncConflict: model.conflict ? { remote } : null,
    syncError: storageError || failed?.message || reviewError || channel.error,
    saveStatus: saveStatus(model) || (channel.error ? 'Conexão indisponível' : ''),
    syncState: syncState(model, channel.error),
    retrySync, reloadSharedTrip, downloadConflictCopy, tripChangeBlockReason, hasPendingChanges,
    isCurrentTrip, confirmIconVersion,
  };
}
