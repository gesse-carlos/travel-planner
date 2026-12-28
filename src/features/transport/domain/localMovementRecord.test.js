import { describe, expect, it } from 'vitest';
import { prepareLocalMovement, restorePreferredMovement } from './localMovementRecord.js';

describe('regras do registro de deslocamento local', () => {
  it('AC-TRANSPORTE-09: prepara alternativas sem perder preferência ou vínculo de rota', () => {
    const existing = [
      { id: 'walk', routeKey: 'hotel-museum', from: 'Hotel', to: 'Museu', preferred: true },
    ];
    expect(prepareLocalMovement({
      values: { routeKey: 'hotel-museum', from: 'hotel', to: 'museu', name: '  ' },
      existing,
      id: 'bus',
    })).toMatchObject({
      name: 'hotel → museu',
      routeKey: 'hotel-museum',
      preferred: false,
    });
  });

  it('AC-TRANSPORTE-09: promove a alternativa restante após remover a preferencial', () => {
    expect(restorePreferredMovement([
      { id: 'bus', routeKey: 'route', preferred: false },
    ], { id: 'walk', routeKey: 'route', preferred: true })).toEqual([
      { id: 'bus', routeKey: 'route', preferred: true },
    ]);
  });
});
