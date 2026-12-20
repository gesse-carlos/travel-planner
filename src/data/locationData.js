import { countryNames } from './countries.js';

const EUROPE_CODES = [
  'al', 'ad', 'at', 'by', 'ba', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr',
  'de', 'gr', 'hu', 'is', 'ie', 'it', 'lv', 'li', 'lt', 'lu', 'mt', 'md', 'mc', 'me',
  'nl', 'mk', 'no', 'pl', 'pt', 'ro', 'ru', 'sm', 'rs', 'sk', 'si', 'es', 'se', 'ch',
  'tr', 'ua', 'gb', 'va', 'xk',
];

export const fallbackEuropeanLocations = {
  countries: EUROPE_CODES.map((code) => ({ code, name: countryNames[code] })),
  cities: {
    uk: ['Londres', 'Edimburgo', 'Manchester', 'Liverpool', 'Belfast'],
    gb: ['Londres', 'Edimburgo', 'Manchester', 'Liverpool', 'Belfast'],
    fr: ['Paris', 'Nice', 'Lyon', 'Marselha', 'Bordeaux'],
    nl: ['Amsterdã', 'Roterdã', 'Haia', 'Utrecht', 'Maastricht'],
    ch: ['Zurique', 'Berna', 'Genebra', 'Lucerna', 'Lausana'],
    it: ['Roma', 'Milão', 'Veneza', 'Florença', 'Nápoles'],
    es: ['Madrid', 'Barcelona', 'Sevilha', 'Valência', 'Granada'],
    pt: ['Lisboa', 'Porto', 'Faro', 'Coimbra', 'Braga'],
    de: ['Berlim', 'Munique', 'Hamburgo', 'Frankfurt', 'Colônia'],
    at: ['Viena', 'Salzburgo', 'Innsbruck', 'Graz'],
    gr: ['Atenas', 'Salônica', 'Heraclião', 'Rodes'],
  },
};

let locationsPromise;

const normalizeName = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

const mergeUnique = (...groups) => [...new Set(groups.flat().filter(Boolean))];

export const ensureEuropeanLocations = () => {
  if (locationsPromise) return locationsPromise;
  locationsPromise = Promise.all([
    fetch('https://restcountries.com/v3.1/region/europe?fields=cca2,name,region,capital')
      .then((response) => {
        if (!response.ok) throw new Error('API de países indisponível');
        return response.json();
      }),
    fetch('https://countriesnow.space/api/v0.1/countries')
      .then((response) => {
        if (!response.ok) throw new Error('API de cidades indisponível');
        return response.json();
      }),
  ]).then(([countriesJson, citiesJson]) => {
    const countries = Array.isArray(countriesJson)
      ? countriesJson.filter((country) => country.region === 'Europe').map((country) => {
        const code = String(country.cca2 || '').toLowerCase();
        return code ? { code, name: countryNames[code] || country.name?.common || code } : null;
      }).filter(Boolean)
      : [];
    const apiCities = Array.isArray(citiesJson?.data) ? citiesJson.data : [];
    const cities = {};
    countries.forEach((country) => {
      const match = apiCities.find((entry) => {
        const apiName = normalizeName(entry.country);
        const names = [
          country.name,
          countryNames[country.code],
          country.code === 'gb' ? 'United Kingdom' : '',
          country.code === 'cz' ? 'Czech Republic' : '',
        ].map(normalizeName);
        return names.includes(apiName);
      });
      const fallbackCities = fallbackEuropeanLocations.cities[country.code] || [];
      const capitals = countriesJson.find((entry) => String(entry.cca2 || '').toLowerCase() === country.code)?.capital || [];
      cities[country.code] = mergeUnique(fallbackCities, capitals, match?.cities || []);
    });
    if (!countries.length) throw new Error('Nenhum país europeu foi retornado');
    return { countries: countries.sort((first, second) => first.name.localeCompare(second.name, 'pt-BR')), cities };
  }).catch(() => fallbackEuropeanLocations);
  return locationsPromise;
};

