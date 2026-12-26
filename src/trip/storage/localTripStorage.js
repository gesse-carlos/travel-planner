import { initialState, normalizeTripState } from '../../data/trip.js';
import { isValidStopDateRange } from '../../lib/stops.js';
import { LOCAL_TRIP_KEY } from './storageKeys.js';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const collections = Object.keys(initialState).filter((key) => Array.isArray(initialState[key]));

// Documentos antigos podem omitir áreas. Não normalize uma área inválida para uma lista vazia.
function isTripDocument(value) {
  if (!isObject(value) || !Object.keys(initialState).some((key) => Object.hasOwn(value, key))) return false;
  if ('trip' in value && !isObject(value.trip)) return false;
  if ('dayNotes' in value && !isObject(value.dayNotes)) return false;
  const { name, startDate, totalDays, travelers } = value.trip || {};
  if (name !== undefined && typeof name !== 'string') return false;
  if (startDate !== undefined && !isValidStopDateRange(startDate, startDate)) return false;
  if (totalDays !== undefined && (!Number.isSafeInteger(Number(totalDays)) || Number(totalDays) < 1)) return false;
  if (travelers !== undefined && !Array.isArray(travelers)) return false;
  if (Array.isArray(value.comments) && value.comments.some((item) => typeof item?.createdAt !== 'string')) return false;
  return collections.every((key) => !(key in value) || (Array.isArray(value[key]) && value[key].every(isObject)));
}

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
