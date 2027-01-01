import { normalizeTripState } from '../../data/trip.js';
import { stableStringify } from '../../lib/format.js';

export function canSend(model) {
  return Boolean(model.pending && model.pending === model.stored && !model.storageError
    && !model.inFlight && !model.failed && !model.conflict);
}

export function saveStatus(model) {
  if (model.conflict) return 'Conflito de edição';
  if (model.failed || model.storageError) return 'Sincronização pendente';
  if (model.inFlight || model.pending) return 'Salvando alterações…';
  return '';
}

export function syncState(model, channelError = '') {
  if (model.conflict) return { kind: 'conflict', label: 'Conflito — rascunho preservado' };
  if (model.failed || model.storageError || channelError) return { kind: 'failure', label: 'Falha — rascunho preservado' };
  if (model.inFlight) return { kind: 'pending', label: 'Salvando alterações…' };
  if (model.pending) return { kind: 'pending', label: 'Pendente — salvo neste dispositivo' };
  return { kind: 'synced', label: 'Sincronizado com a viagem compartilhada' };
}

function acknowledge(model, request, trip) {
  // O eco confirma a revisão, mas só o fim da RPC libera o próximo envio.
  const version = Number(trip.version);
  const pending = model.revision > request.revision ? { ...model.pending, baseVersion: version } : null;
  return {
    ...model,
    remote: { ...model.remote, state: request.state, ...trip, version },
    confirmedRevision: request.revision,
    pending,
    failed: null,
    notice: pending ? '' : 'Sincronizado com a viagem compartilhada',
  };
}

export function receiveRemote(model, trip) {
  const version = Number(trip?.version);
  if (!trip?.state || trip.id !== model.scope.tripId || !Number.isSafeInteger(version)
    || version <= Number(model.remote.version)) return model;
  const request = model.inFlight || model.failed?.request;
  if (!model.conflict && request && version === request.baseVersion + 1
    && stableStringify(trip.state) === stableStringify(request.state)) {
    return acknowledge(model, request, trip);
  }

  const remote = { ...model.remote, ...trip, version };
  // Em conflito, só a candidata ao recarregamento acompanha o servidor.
  if (model.pending) return { ...model, remote, conflict: true, failed: null, notice: '' };
  return { ...model, remote, state: normalizeTripState(trip.state), notice: 'Viagem atualizada' };
}

export function finishSave(model, request, result, error) {
  if (model.inFlight !== request) return model;
  const released = { ...model, inFlight: null };
  if (request.revision <= model.confirmedRevision || model.conflict) {
    return result?.conflict ? receiveRemote(released, result) : released;
  }
  if (result?.conflict && result.id === model.scope.tripId && result.state
    && Number(result.version) > Number(model.remote.version)) {
    return receiveRemote(released, result);
  }
  if (error || result?.conflict || (result?.id && result.id !== model.scope.tripId)
    || Number(result?.version) !== request.baseVersion + 1) {
    const detail = error?.message || 'A resposta de salvamento é inválida.';
    return { ...released, failed: { request, message: `Não foi possível sincronizar. A edição foi preservada neste navegador. ${detail}` } };
  }
  return acknowledge(released, request, result);
}

export function receiveIconVersion(model, trip, expectedVersion) {
  if (trip.conflict) return receiveRemote(model, trip);
  const version = Number(trip.version);
  if (trip.id !== model.scope.tripId || version !== expectedVersion + 1 || version < Number(model.remote.version)) return model;
  // A RPC do ícone avança a versão sem modificar o documento.
  const pending = model.pending && Number(model.pending.baseVersion) === expectedVersion
    ? { ...model.pending, baseVersion: version } : model.pending;
  return { ...model, remote: { ...model.remote, ...trip, version }, pending, conflict: model.conflict && pending === model.pending, notice: '' };
}
