import { isValidStopDateRange } from '../lib/stops.js';
import { initialState } from './trip.js';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isScalar = (value) => value === null || value === undefined
  || ['string', 'number', 'boolean'].includes(typeof value);
const knownKeys = Object.keys(initialState);
const collections = knownKeys.filter((key) => Array.isArray(initialState[key]));

const invalid = (path, message) => ({ valid: false, path, message: `${path}: ${message}` });

function validRoutePoints(value) {
  return Array.isArray(value) && value.every((point) => isObject(point)
    && (point.label === undefined || typeof point.label === 'string')
    && (point.coordinates === undefined || point.coordinates === null
      || (Array.isArray(point.coordinates) && point.coordinates.length === 2
        && point.coordinates.every(Number.isFinite))));
}

function validateRecord(value, path) {
  if (!isObject(value)) return invalid(path, 'o registro precisa ser um objeto');
  for (const [key, field] of Object.entries(value)) {
    if (isScalar(field)) continue;
    if (key === 'routePoints' && validRoutePoints(field)) continue;
    if (Array.isArray(field) && field.every(isScalar)) continue;
    return invalid(`${path}.${key}`, 'o valor não é compatível com o documento');
  }
  return { valid: true };
}

function validateTrip(value) {
  if (!isObject(value)) return invalid('trip', 'a viagem precisa ser um objeto');
  const { name, startDate, totalDays, travelers } = value;
  if (name !== undefined && typeof name !== 'string') return invalid('trip.name', 'o nome precisa ser texto');
  if (startDate !== undefined && !isValidStopDateRange(startDate, startDate)) {
    return invalid('trip.startDate', 'a data precisa ser válida');
  }
  if (totalDays !== undefined && (!Number.isSafeInteger(Number(totalDays)) || Number(totalDays) < 1)) {
    return invalid('trip.totalDays', 'a duração precisa ser um inteiro positivo');
  }
  if (travelers !== undefined && (!Array.isArray(travelers) || !travelers.every((traveler) => typeof traveler === 'string'))) {
    return invalid('trip.travelers', 'os viajantes precisam ser uma lista de textos');
  }
  return validateRecord(value, 'trip');
}

export function validateTripDocument(value) {
  if (!isObject(value) || !knownKeys.some((key) => Object.hasOwn(value, key))) {
    return invalid('documento', 'a viagem precisa conter uma área conhecida');
  }
  if ('trip' in value) {
    const result = validateTrip(value.trip);
    if (!result.valid) return result;
  }
  if ('dayNotes' in value) {
    if (!isObject(value.dayNotes) || !Object.values(value.dayNotes).every(isScalar)) {
      return invalid('dayNotes', 'as notas do dia precisam ser textos simples');
    }
  }
  for (const key of collections) {
    if (!(key in value)) continue;
    if (!Array.isArray(value[key])) return invalid(key, 'a área precisa ser uma lista');
    for (let index = 0; index < value[key].length; index += 1) {
      const result = validateRecord(value[key][index], `${key}[${index}]`);
      if (!result.valid) return result;
    }
  }
  return { valid: true };
}

export const isTripDocument = (value) => validateTripDocument(value).valid;

export const INVALID_TRIP_DATA = 'INVALID_TRIP_DATA';

export class InvalidTripDataError extends Error {
  constructor(message, raw) {
    super(message);
    this.name = 'InvalidTripDataError';
    this.code = INVALID_TRIP_DATA;
    this.raw = raw;
  }
}
