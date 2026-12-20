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

export const ensureEuropeanLocations = () => {
  if (!locationsPromise) {
    locationsPromise = fetch(`${import.meta.env.BASE_URL}european-cities.json`)
      .then((response) => {
        if (!response.ok) throw new Error('Catálogo de cidades indisponível');
        return response.json();
      })
      .then((data) => {
        if (!data || typeof data !== 'object' || Array.isArray(data)
          || EUROPE_CODES.some((code) => !Array.isArray(data[code])
            || !data[code].length || data[code].some((city) => typeof city !== 'string' || !city.trim()))) {
          throw new Error('Catálogo de cidades inválido');
        }
        const cities = Object.fromEntries(EUROPE_CODES.map((code) => [
          code,
          [...new Set([...(fallbackEuropeanLocations.cities[code] || []), ...data[code]])],
        ]));
        cities.uk = [...new Set([...fallbackEuropeanLocations.cities.uk, ...cities.gb])];
        return { countries: fallbackEuropeanLocations.countries, cities };
      })
      .catch((error) => {
        locationsPromise = undefined;
        throw error;
      });
  }
  return locationsPromise;
};

