import { describe, expect, it } from 'vitest';
import { getPageFromPath, getPathForPage } from './routes.js';

describe('rotas do planejador', () => {
  it('AC-NAV-01: mantém uma rota amigável e estável para cada seção', () => {
    const paths = {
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
    };

    for (const [page, path] of Object.entries(paths)) {
      expect(getPathForPage(page)).toBe(path);
      expect(getPageFromPath(path)).toBe(page);
    }
  });

  it('AC-NAV-01: aceita barra final e ignora query e fragmento', () => {
    expect(getPageFromPath('/hospedagens/')).toBe('stays');
    expect(getPageFromPath('/cronograma?mes=2027-11#dias')).toBe('schedule');
  });

  it('AC-NAV-01: retorna à visão geral para caminhos desconhecidos', () => {
    expect(getPageFromPath('/not-a-section')).toBe('overview');
    expect(getPathForPage('not-a-section')).toBe('/');
  });
});
