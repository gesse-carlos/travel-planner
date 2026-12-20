import { describe, expect, it } from 'vitest';
import { validateTraceability } from './check-acceptance-criteria.js';

const criterion = 'AC-CRONO-01';
const areaPath = 'docs/criteria/cronograma.md';
const scheduleSource = 'src/pages/Schedule.jsx';
const criterionLine = (id = criterion, description = 'Comportamento') =>
  `- **${id} — ${description}:** resultado esperado.`;
const areaDocument = (content = criterionLine()) => ({
  path: areaPath,
  content: `# Cronograma — critérios de aceite

<!-- criteria-area: cronograma -->
<!-- criteria-scope: ${scheduleSource}, src/lib/stops.js -->

## Critérios

### Cronograma

${content}

## Matriz de rastreabilidade

| Critério | Teste automatizado |
|---|---|
| ${criterion} | \`src/pages/Schedule.test.jsx\` |
`,
});
const namedTest = (id = criterion) => ({
  path: 'src/pages/Schedule.test.jsx',
  content: `it('${id}: verifica o resultado', () => { expect(true).toBe(true); });`,
});
const runGate = ({
  sourcePath = scheduleSource,
  document = areaDocument(),
  documents = [document],
  index = `# Funcionalidades\n\n- [Cronograma](./${areaPath})\n`,
  diff = `+${criterionLine()}`,
  criteriaChanges,
  docsChanged = true,
  tests = [namedTest()],
} = {}) => validateTraceability({
  functionalPaths: [sourcePath],
  criteriaChanged: criteriaChanges || (docsChanged ? [{ path: areaPath, diff }] : []),
  index,
  criteriaDocuments: documents,
  changedTests: tests,
});

describe('gate de rastreabilidade', () => {
  it('exige o documento da área quando um arquivo funcional da área muda', () => {
    expect(runGate({
      docsChanged: false,
    })).toContain(`O arquivo funcional ${scheduleSource} mudou; atualize também ${areaPath}.`);
  });

  it('reprova código funcional quando a documentação da área está ausente', () => {
    const errors = validateTraceability({
      functionalPaths: [scheduleSource],
      criteriaChanged: [],
      index: `# Funcionalidades\n\n- [Cronograma](./${areaPath})\n`,
      criteriaDocuments: [],
      changedTests: [],
    });

    expect(errors).toContain(`FUNCIONALIDADES.md aponta para documento ausente: ${areaPath}.`);
    expect(errors).toContain('Código funcional mudou, mas nenhum documento de área em docs/criteria/ foi atualizado.');
  });

  it('reprova documentação de área malformada', () => {
    const malformed = {
      ...areaDocument(),
      content: areaDocument().content.replace('<!-- criteria-scope: src/pages/Schedule.jsx, src/lib/stops.js -->', ''),
    };

    expect(runGate({ document: malformed })).toContain(
      `${areaPath} precisa declarar criteria-scope com caminhos funcionais válidos.`,
    );
  });

  it('valida o índice e os documentos mesmo em mudanças somente de documentação', () => {
    const malformed = {
      ...areaDocument(),
      content: areaDocument().content.replace('## Matriz de rastreabilidade', '## Matriz ausente'),
    };
    const errors = validateTraceability({
      functionalPaths: [],
      criteriaChanged: [{ path: areaPath, diff: '' }],
      index: `# Funcionalidades\n\n- [Cronograma](./${areaPath})\n`,
      criteriaDocuments: [malformed],
      changedTests: [],
    });

    expect(errors).toContain(`${areaPath} precisa conter a seção "## Matriz de rastreabilidade".`);
  });

  it('aceita a inclusão de critério quando o teste alterado cita o mesmo ID', () => {
    const newCriterion = 'AC-CRONO-09';
    const document = areaDocument(`${criterionLine()}\n${criterionLine(newCriterion, 'Novo comportamento')}`);

    expect(runGate({
      document,
      diff: `+${criterionLine(newCriterion, 'Novo comportamento')}`,
      tests: [namedTest(newCriterion)],
    })).toEqual([]);
  });

  it('aceita critério alterado com teste correspondente na mesma mudança', () => {
    const document = areaDocument(criterionLine(criterion, 'Comportamento atualizado'));

    expect(runGate({
      document,
      diff: `-${criterionLine()}\n+${criterionLine(criterion, 'Comportamento atualizado')}`,
    })).toEqual([]);
  });

  it('exige o documento de área correspondente, não outro documento alterado', () => {
    const otherArea = {
      ...areaDocument(),
      path: 'docs/criteria/interface.md',
      content: areaDocument().content
        .replace('criteria-area: cronograma', 'criteria-area: interface')
        .replace('src/pages/Schedule.jsx, src/lib/stops.js', 'src/lib/routes.js'),
    };

    expect(runGate({
      document: otherArea,
      index: `# Funcionalidades\n\n- [Interface](./${otherArea.path})\n`,
    })).toContain(`O arquivo funcional ${scheduleSource} não está associado a um criteria-scope de área.`);
  });

  it('exige que cada área afetada tenha seu próprio critério alterado', () => {
    const newCriterion = 'AC-NAV-06';
    const interfacePath = 'docs/criteria/interface.md';
    const interfaceDocument = {
      ...areaDocument(criterionLine(newCriterion)),
      path: interfacePath,
      content: areaDocument(criterionLine(newCriterion))
        .content
        .replace('criteria-area: cronograma', 'criteria-area: interface')
        .replace('src/pages/Schedule.jsx, src/lib/stops.js', 'src/lib/routes.js'),
    };

    expect(runGate({
      documents: [areaDocument(), interfaceDocument],
      index: `# Funcionalidades\n\n- [Cronograma](./${areaPath})\n- [Interface](./${interfacePath})\n`,
      criteriaChanges: [
        { path: areaPath, diff: '+Atualização descritiva sem critério.' },
        { path: interfacePath, diff: `+${criterionLine(newCriterion)}` },
      ],
      tests: [namedTest(newCriterion)],
    })).toContain(`Atualize ou adicione um critério com ID no documento correspondente ${areaPath}.`);
  });

  it('ignora referências da matriz ao identificar os critérios alterados', () => {
    const otherCriterion = 'AC-CRONO-02';
    const document = areaDocument(`${criterionLine()}\n${criterionLine(otherCriterion)}`);

    expect(runGate({
      document,
      diff: `+${criterionLine()}\n+| ${criterion}, ${otherCriterion} | src/pages/Schedule.test.jsx |`,
    })).toEqual([]);
  });

  it('aceita o ID no nome de uma asserção pgTAP alterada', () => {
    expect(runGate({
      tests: [{
        path: 'supabase/tests/schedule.test.sql',
        content: `select throws_ok($$select false$$, '42501', 'negado', '${criterion}: rejeita operação sem autorização');`,
      }],
    })).toEqual([]);
  });

  it('não conta um comentário solto como teste pgTAP', () => {
    expect(runGate({
      tests: [{
        path: 'supabase/tests/schedule.test.sql',
        content: `-- ${criterion}: esta não é uma asserção`,
      }],
    })).toContain(`O critério ${criterion} precisa de um caso de teste alterado/adicionado cujo nome contenha o mesmo ID.`);
  });

  it('não exige rastreabilidade em alterações sem código funcional', () => {
    expect(validateTraceability({
      functionalPaths: [],
      criteriaChanged: [],
      index: '',
      criteriaDocuments: [],
      changedTests: [],
    })).toEqual([]);
  });
});
