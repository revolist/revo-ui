import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { resolveConfig } from 'prettier';

const root = fileURLToPath(new URL('../', import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: fileURLToPath(
    new URL('../eslint.config.mjs', import.meta.url),
  ),
});
const source = 'package/calendar/style-probe.tsx';

test('root readability config parses TSX and reports structural warnings', async () => {
  const [result] = await eslint.lintText(
    'export function view(a: boolean, b: boolean) { return a ? <span /> : b ? <div /> : null; }',
    { filePath: source },
  );
  assert.equal(result.errorCount, 0);
  assert.ok(result.messages.some(({ ruleId }) => ruleId === 'no-nested-ternary'));
});

test('readability budgets apply to products, not complete regression scenarios', async () => {
  const config = await eslint.calculateConfigForFile(source);
  assert.equal(config.rules['max-lines'][0], 1);
  assert.equal(config.rules['max-lines'][1].max, 350);
  assert.equal(config.rules['max-lines-per-function'][1].max, 60);
  assert.equal(config.rules.complexity[1].max, 12);
  for (const path of [
    'package/core/style-probe.ts',
    'internal/dates/src/style-probe.ts',
    'internal/chart-utils/src/style-probe.ts',
    'src/style-probe.tsx',
    'examples/ssr/astro/src/style-probe.ts',
  ]) {
    assert.equal((await eslint.calculateConfigForFile(path)).rules['max-depth'][0], 1);
  }
  const regression = await eslint.calculateConfigForFile(
    'package/calendar/style-probe.test.ts',
  );
  assert.equal(regression.rules['max-lines'][0], 0);
  assert.equal(regression.rules.complexity[0], 0);
  assert.equal(regression.rules.curly[0], 1);
});

test('generated, fixture and build code is outside the root audit', async () => {
  for (const path of [
    'package/component-controls/style-probe.ts',
    'package/angular-components/style-probe.ts',
    'package/svelte-entries/style-probe.ts',
    'internal/dates/test-fixtures/style-probe.ts',
    'dist/style-probe.js',
  ]) {
    assert.equal(await eslint.isPathIgnored(path), true, path);
  }
});

test('Prettier keeps the shared formatting contract', async () => {
  const config = await resolveConfig(new URL('../package.json', import.meta.url).pathname);
  assert.equal(config.printWidth, 80);
  assert.equal(config.tabWidth, 2);
  assert.equal(config.singleQuote, true);
  assert.equal(config.trailingComma, 'all');
  assert.equal(config.proseWrap, 'preserve');
  assert.ok(config.plugins.includes('prettier-plugin-astro'));
  assert.ok(config.plugins.includes('prettier-plugin-svelte'));
});
