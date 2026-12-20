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

  it('ignora referências da matriz de rastreabilidade ao identificar critérios alterados', () => {
    const otherCriterion = 'AC-OUTRO-01';
    const fullCatalog = `${catalog}\n- **${otherCriterion} — Outro comportamento:** resultado esperado.`;
    expect(validateTraceability({
      functionalSourceChanged: true,
      catalogChanged: true,
      catalogDiff: `+${catalog}\n+| ${criterion}, ${otherCriterion} | src/feature.test.jsx |`,
      catalog: fullCatalog,
      changedTests: [namedTest],
    })).toEqual([]);
  });

  it('aceita o ID no nome de uma asserção pgTAP alterada', () => {
    expect(validateTraceability({
      functionalSourceChanged: true,
      catalogChanged: true,
      catalogDiff: `+${catalog}`,
      catalog,
      changedTests: [{
        path: 'supabase/tests/feature.test.sql',
        content: `select throws_ok($$select false$$, '42501', 'negado', '${criterion}: rejeita operação sem autorização');`,
      }],
    })).toEqual([]);
  });

  it('não conta um comentário solto como teste pgTAP', () => {
    expect(validateTraceability({
      functionalSourceChanged: true,
      catalogChanged: true,
      catalogDiff: `+${catalog}`,
      catalog,
      changedTests: [{
        path: 'supabase/tests/feature.test.sql',
        content: `-- ${criterion}: esta não é uma asserção`,
      }],
    })).toContain(`O critério ${criterion} precisa de um caso de teste alterado/adicionado cujo nome contenha o mesmo ID.`);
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
