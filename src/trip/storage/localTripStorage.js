import { initialState, normalizeTripState } from '../../data/trip.js';
import { LOCAL_TRIP_KEY } from './storageKeys.js';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const collections = Object.keys(initialState).filter((key) => Array.isArray(initialState[key]));

// Documentos antigos podem omitir áreas. Não normalize uma área inválida para uma lista vazia.
function isTripDocument(value) {
  if (!isObject(value) || !Object.keys(initialState).some((key) => Object.hasOwn(value, key))) return false;
  if ('trip' in value && !isObject(value.trip)) return false;
  if ('dayNotes' in value && !isObject(value.dayNotes)) return false;
  if (value.trip?.travelers !== undefined && !Array.isArray(value.trip.travelers)) return false;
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
    if (isTripDocument(saved)) return { status: 'ready', state: normalizeTripState(saved) };
  } catch { /* Ofereça o texto original para recuperação. */ }
  return { status: 'invalid', raw };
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
