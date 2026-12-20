import { describe, expect, it } from 'vitest';
import { getPageFromPath, getPathForPage } from './routes.js';
import { getPageTitle } from '../data/navigation.js';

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

  it('AC-NAV-03: identifica o título de cada rota e usa fallback na visão geral', () => {
    const titles = {
      '/': 'Visão geral', '/cronograma': 'Cronograma', '/roteiro-diario': 'Roteiro diário',
      '/lugares': 'Lugares', '/hospedagens': 'Hospedagens', '/transportes': 'Transportes',
      '/orcamento': 'Orçamento', '/reservas': 'Reservas', '/checklists': 'Checklists',
      '/documentos': 'Documentos', '/desconhecida': 'Visão geral',
    };
    for (const [path, title] of Object.entries(titles)) {
      expect(getPageTitle(getPageFromPath(path))).toBe(`${title} | Rota`);
    }
    expect(getPageTitle('unknown')).toBe('Visão geral | Rota');
  });
});
