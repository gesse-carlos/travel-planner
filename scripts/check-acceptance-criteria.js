import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const acceptanceIdPattern = /\bAC-[A-Z0-9]+-\d+\b/g;
const areaPathPattern = /^docs\/criteria\/([a-z0-9-]+)\.md$/;
const criterionLinePattern = /^\s*-\s+\*\*(AC-[A-Z0-9]+-\d+)\s+—/gm;
const sharedSourcePaths = new Set([
  'src/App.jsx',
  'src/main.jsx',
  'src/assets/styles.css',
  'src/components/Empty.jsx',
  'src/components/Field.jsx',
  'src/components/FormModal.jsx',
  'src/components/Icon.jsx',
  'src/components/LoadingPage.jsx',
  'src/components/RecordCard.jsx',
  'src/components/Stat.jsx',
  'src/data/trip.js',
  'src/lib/format.js',
]);

export const extractAcceptanceIds = (text) => [...new Set(text.match(acceptanceIdPattern) || [])];

const containsNamedTest = ({ path, content }, acceptanceId) => {
  const escapedId = acceptanceId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (/^supabase\/tests\/.+\.test\.sql$/i.test(path)) {
    const sql = content.replace(/--.*$/gm, '');
    return sql.split(';').some((statement) =>
      /^\s*select\s+(?:is|isnt|ok|throws_ok|lives_ok|results_eq|set_eq|bag_eq|matches|like|unlike)\s*\(/i.test(statement)
      && new RegExp(`['"\`]${escapedId}:`).test(statement),
    );
  }

  const declarationPattern = new RegExp(`\\b(?:it|test|Deno\\.test)\\s*\\(\\s*(['"\`])([^\\n]*?)\\1`);
  return [...content.matchAll(new RegExp(declarationPattern.source, 'g'))]
    .some(([, , title]) => title.includes(acceptanceId) && new RegExp(escapedId).test(title));
};

const getAreaMetadata = (document) => {
  const area = document.content.match(/^<!-- criteria-area: ([a-z0-9-]+) -->$/m)?.[1];
  const scopeText = document.content.match(/^<!-- criteria-scope: (.+) -->$/m)?.[1];
  return {
    area,
    scope: scopeText ? scopeText.split(',').map((path) => path.trim()).filter(Boolean) : [],
  };
};

const scopeIncludesPath = (scope, sourcePath) =>
  scope.some((entry) => entry.endsWith('/') ? sourcePath.startsWith(entry) : sourcePath === entry);

export const validateCriteriaDocuments = ({ index, documents }) => {
  const errors = [];
  const linkedPaths = new Set(
    [...index.matchAll(/\]\(\.\/(docs\/criteria\/[a-z0-9-]+\.md)\)/g)].map(([, path]) => path),
  );
  const ids = new Map();

  for (const document of documents) {
    const match = document.path.match(areaPathPattern);
    if (!match) {
      errors.push(`${document.path} não é um documento de área válido em docs/criteria/.`);
      continue;
    }

    const { area, scope } = getAreaMetadata(document);
    const scopeEntries = document.content.match(/^<!-- criteria-scope: (.+) -->$/m)?.[1]
      ?.split(',')
      .map((path) => path.trim()) || [];
    if (!document.content.startsWith('# ') || !document.content.includes('\n## Critérios\n')) {
      errors.push(`${document.path} precisa de título e da seção "## Critérios".`);
    }
    if (area !== match[1]) {
      errors.push(`${document.path} precisa declarar criteria-area igual ao nome do arquivo (${match[1]}).`);
    }
    if (!scope.length || scopeEntries.some((path) => !/^(?:src|supabase)\/[A-Za-z0-9._/-]+$/.test(path))) {
      errors.push(`${document.path} precisa declarar criteria-scope com caminhos funcionais válidos.`);
    }
    if (!document.content.includes('\n## Matriz de rastreabilidade\n')) {
      errors.push(`${document.path} precisa conter a seção "## Matriz de rastreabilidade".`);
    }
    if (!linkedPaths.has(document.path)) {
      errors.push(`FUNCIONALIDADES.md não lista o documento de área ${document.path}.`);
    }

    for (const [, id] of document.content.matchAll(criterionLinePattern)) {
      if (ids.has(id)) {
        errors.push(`O ID ${id} aparece em mais de um documento de critérios.`);
      } else {
        ids.set(id, document.path);
      }
    }
    if (!criterionLinePattern.test(document.content)) {
      errors.push(`${document.path} não contém critérios com IDs no formato "- **AC-AREA-01 — ...".`);
    }
    criterionLinePattern.lastIndex = 0;
  }

  for (const linkedPath of linkedPaths) {
    if (!documents.some(({ path }) => path === linkedPath)) {
      errors.push(`FUNCIONALIDADES.md aponta para documento ausente: ${linkedPath}.`);
    }
  }

  return { errors, ids, metadata: new Map(documents.map((document) => [document.path, getAreaMetadata(document)])) };
};

export const validateTraceability = ({
  functionalPaths,
  criteriaChanged,
  index,
  criteriaDocuments,
  changedTests,
}) => {
  if (!functionalPaths.length) {
    return validateCriteriaDocuments({ index, documents: criteriaDocuments }).errors;
  }

  const { errors, ids, metadata } = validateCriteriaDocuments({ index, documents: criteriaDocuments });
  const changedPaths = new Set(criteriaChanged.map(({ path }) => path));
  const requiredAreaPaths = new Set();
  if (!changedPaths.size) {
    errors.push('Código funcional mudou, mas nenhum documento de área em docs/criteria/ foi atualizado.');
  }

  for (const sourcePath of functionalPaths) {
    if (sharedSourcePaths.has(sourcePath)) continue;
    const matchingAreas = criteriaDocuments
      .filter((document) => scopeIncludesPath(metadata.get(document.path)?.scope || [], sourcePath))
      .map(({ path }) => path);
    if (!matchingAreas.length) {
      errors.push(`O arquivo funcional ${sourcePath} não está associado a um criteria-scope de área.`);
      continue;
    }
    for (const areaPath of matchingAreas) {
      requiredAreaPaths.add(areaPath);
      if (!changedPaths.has(areaPath)) {
        errors.push(`O arquivo funcional ${sourcePath} mudou; atualize também ${areaPath}.`);
      }
    }
  }

  const changedIdsByArea = new Map();
  for (const { path, diff } of criteriaChanged) {
    const changedLines = diff.split(/\r?\n/).filter((line) => line.startsWith('+') && !line.startsWith('+++'));
    const changedCriteria = changedLines.filter((line) => /^\+\s*-\s*\*\*AC-[A-Z0-9]+-\d+\b/.test(line));
    const changedIds = extractAcceptanceIds(changedCriteria.join('\n')).filter((id) => ids.has(id));
    changedIdsByArea.set(path, changedIds);
  }
  const changedIds = [...new Set([...changedIdsByArea.values()].flat())];

  if (!changedIds.length) {
    errors.push('Atualize ou adicione um critério com ID em um documento de área junto da mudança funcional.');
  }

  for (const areaPath of requiredAreaPaths) {
    if (!changedIdsByArea.get(areaPath)?.length) {
      errors.push(`Atualize ou adicione um critério com ID no documento correspondente ${areaPath}.`);
    }
  }

  for (const id of changedIds) {
    if (!changedTests.some((test) => containsNamedTest(test, id))) {
      errors.push(`O critério ${id} precisa de um caso de teste alterado/adicionado cujo nome contenha o mesmo ID.`);
    }
  }

  return [...new Set(errors)];
};

const readGit = (args) => execFileSync('git', args, { encoding: 'utf8' });

const readHeadFile = (path) => readGit(['show', `HEAD:${path}`]);

const run = () => {
  const baseRef = process.argv[2];
  if (!baseRef) {
    throw new Error('Informe a referência da branch base, por exemplo: npm run check:criteria -- origin/main');
  }

  const changedPaths = readGit(['diff', '--name-only', `${baseRef}...HEAD`])
    .split(/\r?\n/)
    .filter(Boolean);
  const functionalPaths = changedPaths.filter((path) =>
    (/^src\//i.test(path) && !/\.test\.[^.]+$/i.test(path))
    || /^supabase\/(?:migrations|functions)\/.+\.(?:sql|js|ts)$/i.test(path),
  );
  const criteriaChangedPaths = changedPaths.filter((path) => areaPathPattern.test(path));
  const indexChanged = changedPaths.includes('FUNCIONALIDADES.md');

  if (!functionalPaths.length && !criteriaChangedPaths.length && !indexChanged) {
    console.log('Nenhuma alteração em código funcional ou migrations; gate de rastreabilidade não se aplica.');
    return;
  }

  const areaPaths = readGit(['ls-tree', '-r', '--name-only', 'HEAD', '--', 'docs/criteria'])
    .split(/\r?\n/)
    .filter((path) => areaPathPattern.test(path));
  const criteriaDocuments = areaPaths.map((path) => ({ path, content: readHeadFile(path) }));
  const criteriaChanged = criteriaChangedPaths.map((path) => ({
    path,
    diff: readGit(['diff', '--unified=0', `${baseRef}...HEAD`, '--', path]),
  }));
  const testPaths = changedPaths.filter((path) =>
    /^(?:src|tests|scripts|supabase\/functions)\/.+\.test\.[cm]?[jt]sx?$/i.test(path)
    || /^supabase\/functions\/.+_test\.[jt]s$/i.test(path)
    || /^supabase\/tests\/.+\.test\.sql$/i.test(path),
  );
  const changedTests = testPaths.map((path) => {
    try {
      return { path, content: readHeadFile(path) };
    } catch {
      return { path, content: '' };
    }
  });
  const errors = validateTraceability({
    functionalPaths,
    criteriaChanged,
    index: readHeadFile('FUNCIONALIDADES.md'),
    criteriaDocuments,
    changedTests,
  });

  if (errors.length) {
    console.error('Gate de critérios de aceite reprovado:');
    errors.forEach((error) => console.error(`- ${error}`));
    process.exitCode = 1;
    return;
  }

  console.log(functionalPaths.length
    ? 'Código funcional, critérios por área e testes estão rastreados.'
    : 'Índice e documentos de critérios por área estão válidos.');
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
