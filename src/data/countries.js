export const countryStyles = {
  flight: { color: '#d8d8ca', ink: '#53625b' },
  gb: { color: '#1d4565', ink: '#fff' },
  uk: { color: '#1d4565', ink: '#fff' },
  fr: { color: '#354f9e', ink: '#fff' },
  nl: { color: '#d76c38', ink: '#fff' },
  ch: { color: '#db3d42', ink: '#fff' },
  it: { color: '#27805a', ink: '#fff' },
};
export const countryNames = {
  al: 'Albânia', ad: 'Andorra', at: 'Áustria', by: 'Bielorrússia', ba: 'Bósnia e Herzegovina',
  be: 'Bélgica', bg: 'Bulgária', hr: 'Croácia', cy: 'Chipre', cz: 'Chéquia', dk: 'Dinamarca',
  ee: 'Estônia', fi: 'Finlândia', fr: 'França', de: 'Alemanha', gr: 'Grécia', hu: 'Hungria',
  is: 'Islândia', ie: 'Irlanda', it: 'Itália', lv: 'Letônia', li: 'Liechtenstein', lt: 'Lituânia',
  lu: 'Luxemburgo', mt: 'Malta', md: 'Moldávia', mc: 'Mônaco', me: 'Montenegro',
  nl: 'Países Baixos', mk: 'Macedônia do Norte', no: 'Noruega', pl: 'Polônia', pt: 'Portugal',
  ro: 'Romênia', ru: 'Rússia', sm: 'San Marino', rs: 'Sérvia', sk: 'Eslováquia',
  si: 'Eslovênia', es: 'Espanha', se: 'Suécia', ch: 'Suíça', tr: 'Turquia', ua: 'Ucrânia',
  gb: 'Reino Unido', uk: 'Reino Unido', va: 'Cidade do Vaticano', xk: 'Kosovo',
};
export const countryFlags = {
  al: '🇦🇱', ad: '🇦🇩', at: '🇦🇹', by: '🇧🇾', ba: '🇧🇦', be: '🇧🇪', bg: '🇧🇬', hr: '🇭🇷',
  cy: '🇨🇾', cz: '🇨🇿', dk: '🇩🇰', ee: '🇪🇪', fi: '🇫🇮', fr: '🇫🇷', de: '🇩🇪', gr: '🇬🇷',
  hu: '🇭🇺', is: '🇮🇸', ie: '🇮🇪', it: '🇮🇹', lv: '🇱🇻', li: '🇱🇮', lt: '🇱🇹', lu: '🇱🇺',
  mt: '🇲🇹', md: '🇲🇩', mc: '🇲🇨', me: '🇲🇪', nl: '🇳🇱', mk: '🇲🇰', no: '🇳🇴',
  pl: '🇵🇱', pt: '🇵🇹', ro: '🇷🇴', ru: '🇷🇺', sm: '🇸🇲', rs: '🇷🇸', sk: '🇸🇰',
  si: '🇸🇮', es: '🇪🇸', se: '🇸🇪', ch: '🇨🇭', tr: '🇹🇷', ua: '🇺🇦', gb: '🇬🇧',
  uk: '🇬🇧', va: '🇻🇦', xk: '🇽🇰',
};
export const normalizeCityName = (city) => String(city || '').trim().toLowerCase();
export const sameCity = (first, second) => {
  const normalizedFirst = normalizeCityName(first);
  return normalizedFirst !== '' && normalizedFirst === normalizeCityName(second);
};
const countryAliases = {
  gb: ['reino unido', 'united kingdom', 'great britain', 'gb'],
  uk: ['reino unido', 'united kingdom', 'uk'],
  fr: ['frança', 'france', 'fr'],
  nl: ['países baixos', 'holanda', 'netherlands', 'nl'],
  ch: ['suíça', 'switzerland', 'ch'],
  it: ['itália', 'italia', 'italy', 'it'],
};
Object.entries(countryNames).forEach(([code, name]) => {
  countryAliases[code] = [...new Set([...(countryAliases[code] || []), code, name.toLowerCase(), name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()])];
});
export const countryMatches = (stop, country) => countryAliases[stop.country]?.includes(country?.trim().toLowerCase());
export const getCountryCode = (country) =>
  Object.keys(countryNames).find((code) => code === String(country || '').trim().toLowerCase())
  || Object.keys(countryAliases).find((code) => countryMatches({ country: code }, country));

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
