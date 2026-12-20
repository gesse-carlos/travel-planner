import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const acceptanceIdPattern = /\bAC-[A-Z0-9]+-\d+\b/g;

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

export const validateTraceability = ({
  functionalSourceChanged,
  catalogChanged,
  catalogDiff,
  catalog,
  changedTests,
}) => {
  if (!functionalSourceChanged) return [];

  const errors = [];
  if (!catalogChanged) {
    return ['Código funcional mudou, mas FUNCIONALIDADES.md não foi atualizado.'];
  }

  const currentIds = new Set(extractAcceptanceIds(catalog));
  const changedLines = catalogDiff.split(/\r?\n/).filter((line) => line.startsWith('+') && !line.startsWith('+++'));
  const changedCriteria = changedLines.filter((line) => /^\+\s*-\s*\*\*AC-[A-Z0-9]+-\d+\b/.test(line));
  const changedIds = extractAcceptanceIds(changedCriteria.join('\n')).filter((id) => currentIds.has(id));

  if (!changedIds.length) {
    return ['Atualize ou adicione um critério com ID em FUNCIONALIDADES.md junto da mudança funcional.'];
  }

  for (const id of changedIds) {
    const hasChangedTest = changedTests.some((test) => containsNamedTest(test, id));
    if (!hasChangedTest) {
      errors.push(`O critério ${id} precisa de um caso de teste alterado/adicionado cujo nome contenha o mesmo ID.`);
    }
  }

  return errors;
};

const readGit = (args) => execFileSync('git', args, { encoding: 'utf8' });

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

  if (!functionalPaths.length) {
    console.log('Nenhuma alteração em código funcional ou migrations; gate de rastreabilidade não se aplica.');
    return;
  }

  const catalogChanged = changedPaths.includes('FUNCIONALIDADES.md');
  const catalogDiff = catalogChanged
    ? readGit(['diff', '--unified=0', `${baseRef}...HEAD`, '--', 'FUNCIONALIDADES.md'])
    : '';
  const catalog = catalogChanged ? readGit(['show', 'HEAD:FUNCIONALIDADES.md']) : '';
  const testPaths = changedPaths.filter((path) =>
    /^(?:src|tests|scripts|supabase\/functions)\/.+\.test\.[cm]?[jt]sx?$/i.test(path)
    || /^supabase\/functions\/.+_test\.[jt]s$/i.test(path)
    || /^supabase\/tests\/.+\.test\.sql$/i.test(path),
  );
  const changedTests = testPaths.map((path) => {
    try {
      return { path, content: readGit(['show', `HEAD:${path}`]) };
    } catch {
      return { path, content: '' };
    }
  });
  const errors = validateTraceability({
    functionalSourceChanged: true,
    catalogChanged,
    catalogDiff,
    catalog,
    changedTests,
  });

  if (errors.length) {
    console.error('Gate de critérios de aceite reprovado:');
    errors.forEach((error) => console.error(`- ${error}`));
    process.exitCode = 1;
    return;
  }

  console.log('Código funcional, critérios de aceite e testes estão rastreados.');
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
