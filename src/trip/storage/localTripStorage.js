import { initialState, normalizeTripState } from '../../data/trip.js';
import { isTripDocument } from '../../data/tripValidation.js';
import { LOCAL_TRIP_KEY } from './storageKeys.js';

// Documentos antigos podem omitir áreas. Não normalize uma área inválida para uma lista vazia.

export const LOCAL_TRIP_CONFLICT = 'LOCAL_TRIP_CONFLICT';

export class LocalTripConflictError extends Error {
  constructor({ expectedRaw, currentRaw, draftRaw, message = 'A cópia local mudou em outra aba. Baixe o rascunho antes de escolher como continuar.' }) {
    super(message);
    this.name = 'LocalTripConflictError';
    this.code = LOCAL_TRIP_CONFLICT;
    this.expectedRaw = expectedRaw;
    this.currentRaw = currentRaw;
    this.draftRaw = draftRaw;
  }
}

function readCurrentRaw() {
  return localStorage.getItem(LOCAL_TRIP_KEY);
}

function assertCurrentRaw(expectedRaw, draftRaw) {
  const currentRaw = readCurrentRaw();
  if (currentRaw !== expectedRaw) {
    throw new LocalTripConflictError({ expectedRaw, currentRaw, draftRaw });
  }
  return currentRaw;
}

function writeRaw(raw, expectedRaw) {
  assertCurrentRaw(expectedRaw, raw);
  localStorage.setItem(LOCAL_TRIP_KEY, raw);
  const currentRaw = readCurrentRaw();
  if (currentRaw !== raw) {
    throw new LocalTripConflictError({ expectedRaw: raw, currentRaw, draftRaw: raw });
  }
  return raw;
}

function conflictDuringRead(raw, currentRaw) {
  return {
    status: 'conflict',
    raw,
    previousRaw: raw,
    currentRaw,
    message: 'A cópia local mudou durante a leitura. Escolha qual conteúdo deseja preservar antes de continuar.',
  };
}

export function readLocalTrip() {
  let raw;
  try {
    raw = localStorage.getItem(LOCAL_TRIP_KEY);
    const currentRaw = localStorage.getItem(LOCAL_TRIP_KEY);
    if (currentRaw !== raw) return conflictDuringRead(raw, currentRaw);
  } catch {
    return { status: 'unavailable' };
  }
  if (raw === null) return { status: 'missing', state: initialState };
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch { /* Ofereça o texto original para recuperação. */ }
  if (saved === undefined) return { status: 'invalid', raw };
  let currentRaw;
  try {
    currentRaw = localStorage.getItem(LOCAL_TRIP_KEY);
  } catch {
    return { status: 'unavailable' };
  }
  if (currentRaw !== raw) return conflictDuringRead(raw, currentRaw);
  if (isTripDocument(saved)) {
    const state = normalizeTripState(saved);
    const repaired = ['transports', 'localMovements'].filter(key =>
      saved[key]?.some((item, index) => item.linkedBudgetId !== state[key][index].linkedBudgetId));
    if (!repaired.length) return { status: 'ready', state, raw };

    // Preserve o documento original, inclusive áreas ausentes em versões antigas.
    for (const key of repaired) saved[key] = state[key];
    return { status: 'ready', state, raw, repair: { raw, saved } };
  }
  return { status: 'invalid', raw };
}

export function persistLocalRepair({ raw, saved }) {
  const repaired = JSON.stringify(saved);
  const current = localStorage.getItem(LOCAL_TRIP_KEY);
  if (current === repaired) return repaired;
  return writeRaw(repaired, raw);
}

export function writeLocalTrip(state, options = {}) {
  const raw = JSON.stringify(state);
  const expectedRaw = Object.hasOwn(options, 'expectedRaw')
    ? options.expectedRaw
    : readCurrentRaw();
  return writeRaw(raw, expectedRaw);
}

export function resetLocalTrip(raw) {
  writeLocalTrip(initialState, { expectedRaw: raw });
}
