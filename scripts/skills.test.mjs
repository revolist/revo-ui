import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { stripTypeScriptTypes } from 'node:module';
import { componentModels } from '../package/component-metadata.ts';
import './skill-catalog.mjs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const adapters = read('skills/revo-ui/references/adapters.md');

for (const name of ['revo-ui', 'revo-ui-review']) {
  test(name + ' can be installed independently', () => {
    const dir = new URL('skills/' + name + '/', root);
    const skill = read(new URL('SKILL.md', dir));
    assert.equal(skill.split('\n')[1], 'name: ' + name);
    assert.match(skill, /^description: .+/m);
    assert.ok(
      read(new URL('agents/openai.yaml', dir)).includes('$' + name + ' '),
    );
    for (const file of readdirSync(dir, { recursive: true })) {
      if (!file.endsWith('.md')) continue;
      const source = new URL(file, dir);
      for (const [, path] of read(source).matchAll(/\]\(([^)]+)\)/g)) {
        const target = new URL(path, source);
        if (target.protocol === 'https:') continue;
        assert.ok(target.href.startsWith(dir.href), path);
        assert.ok(read(target).length, path);
      }
    }
  });
}

test('Switch examples match named adapter contracts', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const entry of [
    'react',
    'vue',
    'angular',
    'svelte',
    'preact',
    'framework',
  ]) {
    assert.ok(pkg.exports['./' + entry], entry);
    assert.ok(adapters.includes('@revolist/ui/' + entry), entry);
  }
  assert.deepEqual(componentModels.Switch, {
    prop: 'checked',
    callback: 'onChange',
  });
  assert.match(read('package/react.ts'), /export const Switch\b/);
  assert.match(read('package/preact.ts'), /export const Switch\b/);
  assert.match(
    read('package/vue.ts'),
    /createVueAdapter\(ui.Switch, 'Switch', \{\s*model: \{ prop: 'checked', callback: 'onChange'/,
  );
  const angular = read('package/angular-components/switch.ts');
  assert.match(angular, /selector: 'rv-switch'/);
  assert.match(angular, /get checkedChange\(/);
  assert.match(adapters, /<rv-switch\s[^>]*\(checkedChange\)/);
  assert.match(
    read('package/svelte/Switch.svelte'),
    /checked\s*=\s*\$bindable\(/,
  );
  assert.match(adapters, /bind:checked=/);
});

test('vanilla example reuses its mount, applies false and disposes', async () => {
  const sample = adapters
    .split('## Vanilla TypeScript')[1]
    .split('```ts\n')[1]
    .split('```')[0];
  const body = sample
    .replace(
      "import { createFrameworkMount, uiComponents } from '@revolist/ui/framework';",
      'export function fixture(createFrameworkMount, uiComponents) {',
    )
    .replace(
      'export function mountNotifications',
      'function mountNotifications',
    );
  const code = stripTypeScriptTypes(body + '\nreturn mountNotifications; }');
  const { fixture } = await import(
    'data:text/javascript,' + encodeURIComponent(code)
  );
  const component = Symbol('Switch');
  const host = {};
  const calls = [];
  let update;
  const mount = fixture(
    (target) => {
      assert.equal(target, host);
      calls.push('mount');
      return {
        render(control, props) {
          assert.equal(control, component);
          calls.push(props.checked);
          update = props.onChange;
        },
        destroy() {
          calls.push('destroy');
        },
      };
    },
    { Switch: component },
  );
  const dispose = mount(host);
  update(false);
  update(true);
  dispose();
  assert.deepEqual(calls, ['mount', true, false, true, 'destroy']);
});
