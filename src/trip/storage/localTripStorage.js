import { initialState, normalizeTripState } from '../../data/trip.js';
import { isTripDocument } from '../../data/tripValidation.js';
import { LOCAL_TRIP_KEY } from './storageKeys.js';

// Documentos antigos podem omitir áreas. Não normalize uma área inválida para uma lista vazia.

export function readLocalTrip() {
  let raw;
  try {
    raw = localStorage.getItem(LOCAL_TRIP_KEY);
  } catch {
    return { status: 'unavailable' };
  }
  if (raw === null) return { status: 'missing', state: initialState };
  try {
    const saved = JSON.parse(raw);
    if (isTripDocument(saved)) {
      const state = normalizeTripState(saved);
      const repaired = ['transports', 'localMovements'].filter(key =>
        saved[key]?.some((item, index) => item.linkedBudgetId !== state[key][index].linkedBudgetId));
      if (!repaired.length) return { status: 'ready', state };

      // Preserve o documento original, inclusive áreas ausentes em versões antigas.
      for (const key of repaired) saved[key] = state[key];
      return { status: 'ready', state, repair: { raw, saved } };
    }
  } catch { /* Ofereça o texto original para recuperação. */ }
  return { status: 'invalid', raw };
}

export function persistLocalRepair({ raw, saved }) {
  const current = localStorage.getItem(LOCAL_TRIP_KEY);
  const repaired = JSON.stringify(saved);
  if (current === repaired) return;
  if (current !== raw) throw new Error('A cópia local mudou durante a leitura.');
  localStorage.setItem(LOCAL_TRIP_KEY, repaired);
}

export function writeLocalTrip(state) {
  localStorage.setItem(LOCAL_TRIP_KEY, JSON.stringify(state));
}

export function resetLocalTrip(raw) {
  if (localStorage.getItem(LOCAL_TRIP_KEY) !== raw) {
    throw new Error('A cópia local mudou. Tente ler novamente antes de reiniciar.');
  }
  writeLocalTrip(initialState);
}
