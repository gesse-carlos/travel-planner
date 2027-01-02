import { addDays } from './format.js';
import { countryMatches, sameCity } from '../data/countries.js';
import { getNightCoverage, getStopDateRanges, sortStopsByDate, sumAllocatedDays } from './stops.js';

// Um único ponto deriva a linha do tempo para que cronograma, formulários e
// conflitos usem as mesmas datas, inclusive para registros antigos.
export const deriveSchedule = ({ stops, trip }) => {
  const stopDates = sortStopsByDate(getStopDateRanges(stops, trip.startDate));
  const sumDays = sumAllocatedDays(stops);
  const tripEnd = addDays(trip.startDate, trip.totalDays - 1);
  const coverage = getNightCoverage({ stops: stopDates, tripStartDate: trip.startDate, tripEndDate: tripEnd });
  const nightModel = stopDates.some((stop) => stop.type !== 'flight' && stop.type !== 'day-trip' && stop.checkOut);
  const tripNights = Math.max(0, Number(trip.totalDays) - 1);
  return {
    stopDates,
    sumDays,
    balance: (nightModel ? tripNights : trip.totalDays) - sumDays,
    tripEnd,
    coverage,
    tripNights,
    nightModel,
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
  const inDate = candidates.filter((stop) => {
    const start = stop.start ?? stop.startDate;
    const end = stop.end ?? stop.endDate;
    return start && end && date >= start && date <= end;
  });
  return inDate.at(-1) || candidates[0];
};
