import { countryMatches } from '../../../data/countries.js';
import { getStopCheckout } from '../../../lib/stops.js';

const samePlace = (a, b) => a?.trim().toLowerCase() === b?.trim().toLowerCase() && Boolean(a?.trim());

export const stayFitsStop = (stay, stop) => Boolean(stay.checkIn && stay.checkOut
  && stay.checkIn >= stop.start && stay.checkIn <= stop.end
  && stay.checkOut >= stay.checkIn && stay.checkOut <= getStopCheckout(stop));

export const findStayStop = (stops, stay) => {
  const candidates = stops.filter((stop) => stop.type !== 'flight' && stop.type !== 'day-trip'
    && (stay.city ? [stop.city, stop.name].some((place) => samePlace(place, stay.city)) : countryMatches(stop, stay.country))
    && (!stay.country?.trim() || countryMatches(stop, stay.country)));
  return candidates.find((stop) => stayFitsStop(stay, stop)) || candidates[0];
};

export const findStayConflicts = (stays = [], stops = []) => stays.flatMap((stay) => {
  if (!stay.checkIn || !stay.checkOut) return [];
  const stop = findStayStop(stops, stay);
  if (!stop && stay.city) return [{ stay, stop: null, type: 'city' }];
  if (stop && !stayFitsStop(stay, stop)) return [{ stay, stop, type: 'dates' }];
  return [];
});
