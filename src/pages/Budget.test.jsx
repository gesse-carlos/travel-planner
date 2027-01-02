import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

const stylesheet = readFileSync(resolve(process.cwd(), 'src/assets/styles.css'), 'utf8');

it('AC-ORCAMENTO-01 / UX-12: mantém a tabela larga em rolagem regional sem impor overflow global', () => {
  expect(stylesheet).toMatch(/\.table-scroll\s*\{[^}]*overflow-x: auto/);
  expect(stylesheet).toMatch(/\.data-table\s*\{\s*min-width: 720px/);
});
