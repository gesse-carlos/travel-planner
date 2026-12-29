import { addDays } from './format.js';
import { countryMatches, sameCity } from '../data/countries.js';
import { getStopDateRanges, sortStopsByDate, sumAllocatedDays } from './stops.js';

// Um único ponto deriva a linha do tempo para que cronograma, formulários e
// conflitos usem as mesmas datas, inclusive para registros antigos.
export const deriveSchedule = ({ stops, trip }) => {
  const stopDates = sortStopsByDate(getStopDateRanges(stops, trip.startDate));
  const sumDays = sumAllocatedDays(stops);
  return {
    stopDates,
    sumDays,
    balance: trip.totalDays - sumDays,
    tripEnd: addDays(trip.startDate, trip.totalDays - 1),
  };
};

// An explicit city is authoritative. Country is a fallback only for records
// that do not contain a city, so a repeated visit cannot hide a city conflict.
export const matchesStopLocation = (stop, record, { cityKey = 'city', countryKey = 'country' } = {}) => {
  const city = record?.[cityKey];
  if (String(city || '').trim()) {
    return [stop.city, stop.name].some((place) => sameCity(place, city));
  }
  return countryMatches(stop, record?.[countryKey]);
};

// Visitas repetidas à mesma cidade precisam ser resolvidas pelo período do
// registro, e não pela primeira ocorrência salva no cronograma.
export const findScheduleStop = (stops, date, matches) => {
  const candidates = stops.filter(matches);
  if (!date) return candidates[0];
  return candidates.find((stop) => {
    const start = stop.start ?? stop.startDate;
    const end = stop.end ?? stop.endDate;
    return start && end && date >= start && date <= end;
  }) || candidates[0];
};
