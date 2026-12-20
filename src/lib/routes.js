const routes = Object.freeze({
  overview: '/',
  schedule: '/cronograma',
  itinerary: '/roteiro-diario',
  places: '/lugares',
  stays: '/hospedagens',
  transport: '/transportes',
  budget: '/orcamento',
  reservations: '/reservas',
  checklists: '/checklists',
  documents: '/documentos',
});

const pageByPath = new Map(Object.entries(routes).map(([page, path]) => [path, page]));

const normalizePath = (pathname = '/') => {
  const segments = String(pathname).split(/[?#]/, 1)[0].split('/').filter(Boolean);
  return segments.length ? `/${segments.join('/')}` : '/';
};

export const getPageFromPath = (pathname) => pageByPath.get(normalizePath(pathname)) || 'overview';
export const getPathForPage = (page) => routes[page] || routes.overview;
