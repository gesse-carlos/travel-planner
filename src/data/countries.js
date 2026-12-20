export const countryStyles = {
  flight: { color: '#d8d8ca', ink: '#53625b' },
  uk: { color: '#1d4565', ink: '#fff' },
  fr: { color: '#354f9e', ink: '#fff' },
  nl: { color: '#d76c38', ink: '#fff' },
  ch: { color: '#db3d42', ink: '#fff' },
  it: { color: '#27805a', ink: '#fff' },
};
export const countryNames = { uk: 'Reino Unido', fr: 'França', nl: 'Países Baixos', ch: 'Suíça', it: 'Itália' };
export const normalizeCityName = (city) => String(city || '').trim().toLowerCase();
export const sameCity = (first, second) => {
  const normalizedFirst = normalizeCityName(first);
  return normalizedFirst !== '' && normalizedFirst === normalizeCityName(second);
};
const countryAliases = {
  uk: ['reino unido', 'united kingdom', 'uk'],
  fr: ['frança', 'france', 'fr'],
  nl: ['países baixos', 'holanda', 'netherlands', 'nl'],
  ch: ['suíça', 'switzerland', 'ch'],
  it: ['itália', 'italia', 'italy', 'it'],
};
export const countryMatches = (stop, country) => countryAliases[stop.country]?.includes(country?.trim().toLowerCase());
export const getCountryCode = (country) =>
  Object.keys(countryAliases).find((code) => countryMatches({ country: code }, country));

export const getStayCountry = (stay, destinations) => {
  if (stay.country?.trim()) return getCountryCode(stay.country);
  if (!normalizeCityName(stay.city)) return undefined;
  const matches = destinations.filter((destination) => destination.type !== 'flight'
    && [destination.city, destination.name].some((place) => sameCity(place, stay.city)));
  const codes = new Set(matches.map((destination) => getCountryCode(destination.country)));
  return codes.size === 1 ? [...codes][0] : undefined;
};
export const findDestinationStop = (stops, city, country) => {
  const destinations = stops.filter((stop) => stop.type !== 'flight');
  return destinations.find((stop) => [stop.city, stop.name].some((place) => sameCity(place, city)))
    || destinations.find((stop) => countryMatches(stop, country));
};
