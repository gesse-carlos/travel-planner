import assert from 'node:assert/strict';
import test from 'node:test';
import { getPageFromPath, getPathForPage } from './routes.js';

test('all planner sections have a stable friendly route', () => {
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
    assert.equal(getPathForPage(page), path);
    assert.equal(getPageFromPath(path), page);
  }
});

test('route matching accepts trailing slashes and ignores query/hash components', () => {
  assert.equal(getPageFromPath('/hospedagens/'), 'stays');
  assert.equal(getPageFromPath('/cronograma?mes=2027-11#dias'), 'schedule');
});

test('unknown paths fall back to the overview route', () => {
  assert.equal(getPageFromPath('/not-a-section'), 'overview');
  assert.equal(getPathForPage('not-a-section'), '/');
});
