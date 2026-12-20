import { countryMatches, normalizeCityName, sameCity } from '../data/countries.js';
import { getStopCheckout } from './stops.js';

export const stayFitsStop = (stay, stop) => Boolean(stay.checkIn && stay.checkOut
  && stay.checkIn >= stop.start && stay.checkIn <= stop.end
  && stay.checkOut >= stay.checkIn && stay.checkOut <= getStopCheckout(stop));

export const stayMatchesStop = (stay, stop) => stop.type !== 'flight' && stop.type !== 'day-trip'
  && (normalizeCityName(stay.city) ? [stop.city, stop.name].some((place) => sameCity(place, stay.city)) : countryMatches(stop, stay.country))
  && (!normalizeCityName(stay.country) || countryMatches(stop, stay.country));

export const findStayStop = (stops, stay) => {
  const candidates = stops.filter((stop) => stayMatchesStop(stay, stop));
  return candidates.find((stop) => stayFitsStop(stay, stop)) || candidates[0];
};
