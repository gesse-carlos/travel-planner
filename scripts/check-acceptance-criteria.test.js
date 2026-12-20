import { describe, expect, it } from 'vitest';
import { validateTraceability } from './check-acceptance-criteria.js';

const criterion = 'AC-EXEMPLO-01';
const catalog = `- **${criterion} — Comportamento:** resultado esperado.`;
const namedTest = {
  path: 'src/feature.test.jsx',
  content: `it('${criterion}: verifica o resultado', () => { expect(true).toBe(true); });`,
};

describe('gate de rastreabilidade', () => {
  it('reprova código funcional sem atualização do catálogo', () => {
    expect(validateTraceability({
      functionalSourceChanged: true,
      catalogChanged: false,
      catalogDiff: '',
      catalog: '',
      changedTests: [],
    })).toContain('Código funcional mudou, mas FUNCIONALIDADES.md não foi atualizado.');
  });

  it('reprova critério novo sem teste correspondente alterado', () => {
    expect(validateTraceability({
      functionalSourceChanged: true,
      catalogChanged: true,
      catalogDiff: `+${catalog}`,
      catalog,
      changedTests: [],
    })).toContain(`O critério ${criterion} precisa de um caso de teste alterado/adicionado cujo nome contenha o mesmo ID.`);
  });

  it('aceita código, critério e caso de teste ligados pelo mesmo ID', () => {
    expect(validateTraceability({
      functionalSourceChanged: true,
      catalogChanged: true,
      catalogDiff: `+${catalog}`,
      catalog,
      changedTests: [namedTest],
    })).toEqual([]);
  });

  it('não exige rastreabilidade em alterações sem código funcional', () => {
    expect(validateTraceability({
      functionalSourceChanged: false,
      catalogChanged: true,
      catalogDiff: `+${catalog}`,
      catalog,
      changedTests: [],
    })).toEqual([]);
  });
});
