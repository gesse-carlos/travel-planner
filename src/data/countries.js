export const countryStyles = {
  flight: { color: '#d8d8ca', ink: '#53625b' },
  uk: { color: '#1d4565', ink: '#fff' },
  fr: { color: '#354f9e', ink: '#fff' },
  nl: { color: '#d76c38', ink: '#fff' },
  ch: { color: '#db3d42', ink: '#fff' },
  it: { color: '#27805a', ink: '#fff' },
};
export const countryNames = { uk: 'Reino Unido', fr: 'França', nl: 'Países Baixos', ch: 'Suíça', it: 'Itália' };
const countryAliases = {
  uk: ['reino unido', 'united kingdom', 'uk'],
  fr: ['frança', 'france', 'fr'],
  nl: ['países baixos', 'holanda', 'netherlands', 'nl'],
  ch: ['suíça', 'switzerland', 'ch'],
  it: ['itália', 'italia', 'italy', 'it'],
};
export const countryMatches = (stop, country) => countryAliases[stop.country]?.includes(country?.trim().toLowerCase());
export const findDestinationStop = (stops, city, country) => {
  const destinations = stops.filter((stop) => stop.type !== 'flight');
  return destinations.find((stop) => [stop.city, stop.name].some((place) => place?.toLowerCase() === city?.toLowerCase()))
    || destinations.find((stop) => countryMatches(stop, country));
};
