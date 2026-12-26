import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Linter } from 'eslint';

import config from '../eslint.design-system.config.mjs';

const rule = 'revo-ui/prefer-shared-controls';
const jsx = 'src/design-system-probe.tsx';
const react = 'examples/ssr/nextjs/app/design-system-probe.tsx';
const linter = new Linter();

function lint(code, filename = jsx) {
  const messages = linter.verify(code, config, { filename });
  assert.equal(
    messages.some((message) => message.fatal || !message.ruleId),
    false,
    JSON.stringify(messages),
  );
  return messages.filter((message) => message.ruleId === rule);
}

const view = (body) => `const view = () => (${body});`;

test('ordinary action, toggle and switch give actionable shared-component guidance', () => {
  const samples = [
    [
      '<button type="button" onClick={save}>Save</button>',
      'button',
      /Button from @revolist\/ui\/preact.*variant and size/,
    ],
    [
      '<button type="button" onClick={toggle} aria-pressed={pressed}>Bold</button>',
      'toggle',
      /ToggleButton.*pressed and onPressedChange/,
    ],
    [
      '<button type="button" role="switch" aria-checked={checked} onClick={toggle} />',
      'switch',
      /Switch.*checked, onChange/,
    ],
    [
      '<button type={"button"} onClick={save} />',
      'button',
      /Button from @revolist\/ui\/preact/,
    ],
  ];
  for (const [body, messageId, pattern] of samples) {
    const messages = lint(view(body));
    assert.equal(messages.length, 1, body);
    assert.equal(messages[0].messageId, messageId);
    assert.match(messages[0].message, pattern);
    assert.equal(messages[0].fix, undefined, 'no behavior-changing autofix');
  }
});

test('direct tab and radio button groups report one composition diagnostic', () => {
  for (const [role, itemRole, messageId] of [
    ['tablist', 'tab', 'tabs'],
    ['radiogroup', 'radio', 'segments'],
  ]) {
    const body = `<div role="${role}">
      <button type="button" role="${itemRole}" onClick={a}>A</button>
      <button type="button" role="${itemRole}" onClick={b}>B</button>
    </div>`;
    const messages = lint(view(body));
    assert.equal(messages.length, 1);
    assert.equal(messages[0].messageId, messageId);
    assert.match(
      messages[0].message,
      /SegmentedSwitch.*value, options and onChange/,
    );
    assert.ok(messages[0].message.includes(role));
  }
});

test('Undo/Redo composition recommends only an available framework API', () => {
  const body = view(`<div role="group" aria-label="History">
    <button type="button" onClick={undo} aria-label="Undo" />
    <button type="button" onClick={redo}>Redo</button>
  </div>`);
  const native = lint(body);
  assert.equal(native.length, 1);
  assert.equal(native[0].messageId, 'history');
  assert.match(
    native[0].message,
    /@revolist\/ui\/history-controls.*canUndo\/canRedo/,
  );
  const wrapped = lint(body, react);
  assert.equal(wrapped.length, 1);
  assert.equal(wrapped[0].messageId, 'historyReact');
  assert.match(
    wrapped[0].message,
    /ButtonGroup and SvgButton from @revolist\/ui\/react/,
  );
  assert.doesNotMatch(wrapped[0].message, /Use HistoryControls from/);
});

test('native form semantics, specialized controls and ambiguous syntax are not rewritten', () => {
  for (const body of [
    '<button type="submit" onClick={save}>Submit</button>',
    '<button type="reset" onClick={reset}>Reset</button>',
    '<form><button onClick={save}>Submit</button></form>',
    '<button type={kind} onClick={save}>Action</button>',
    '<button type="button" {...props} onClick={save}>Action</button>',
    '<button type="button" role={role} onClick={save}>Action</button>',
    '<button type="button" role="option" onClick={select}>Option</button>',
    '<button type="button" aria-expanded={open} aria-controls="panel" onClick={toggle}>Panel</button>',
    '<button type="button" aria-haspopup="dialog" onClick={open}>Search</button>',
    '<button type="button" aria-keyshortcuts="Meta+K" onClick={open}>Search</button>',
    '<div role="radiogroup"><input type="radio" name="choice" /></div>',
    '<div role="tablist"><button type="button" role="tab" onClick={a}>A</button><SomeTab /></div>',
    '<Button variant="primary" onClick={save}>Save</Button>',
    '<SegmentedSwitch value={value} options={options} onChange={setValue} />',
    '<HistoryControls canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} />',
    '<SomeComponent text="<button type=button>" />',
  ]) {
    assert.equal(lint(view(body)).length, 0, body);
  }
  assert.equal(
    linter
      .verify(
        view('<button type="button" onClick={save}>Save</button>'),
        config,
        { filename: 'package/owner.tsx' },
      )
      .filter((message) => message.ruleId === rule).length,
    0,
    'shared implementation is out of scope',
  );
});

test('actual Next.js starter remains clean; recreating its save control is rejected', () => {
  const path = 'examples/ssr/nextjs/app/page.tsx';
  const original = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  assert.equal(lint(original, path).length, 0);
  const recreated = original.replace(
    /<SvgButton\b[\s\S]*?\/>/,
    '<button type="button" onClick={() => setCount((value) => value + 1)}>Save {count}</button>',
  );
  assert.notEqual(recreated, original, 'mutation must change actual example');
  const [message, ...remaining] = lint(recreated, path);
  assert.equal(remaining.length, 0);
  assert.equal(message?.messageId, 'button');
  assert.match(message.message, /@revolist\/ui\/react/);
});

test('actual gallery search keeps its specialized dialog trigger and option behavior', () => {
  const path = 'src/global-search.tsx';
  const source = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  assert.match(source, /<button[\s\S]*?aria-haspopup="dialog"/);
  assert.match(source, /<button[\s\S]*?role="option"/);
  assert.equal(lint(source, path).length, 0);
});

test('specialized ARIA, focus ownership, and non-binary state remain native', () => {
  for (const body of [
    '<div role="tablist" aria-orientation="vertical" aria-labelledby="tabs" onKeyDown={manualActivation}><button role="tab" type="button" aria-selected={a} onClick={selectA}>A</button><button role="tab" type="button" aria-selected={b} onClick={selectB}>B</button></div>',
    '<div role="tablist"><button role="tab" type="button" onKeyDown={manualActivation} onClick={a}>A</button><button role="tab" type="button" onClick={b}>B</button></div>',
    '<div role="radiogroup" aria-labelledby="label"><button role="radio" type="button" onClick={a}>A</button><button role="radio" type="button" onClick={b}>B</button></div>',
    '<button type="button" aria-pressed="mixed" onClick={cycle}>Select all</button>',
    '<button type="button" aria-pressed={some ? "mixed" : all} onClick={cycle}>Select all</button>',
    '<button type="button" aria-pressed={undefined} onClick={save}>Save</button>',
    '<button type="button" role="switch" aria-checked={checked} aria-labelledby="setting" ref={ref} onClick={toggle} />',
    '<button type="button" role="switch" aria-checked={checked} aria-controls="panel" onClick={toggle} />',
    '<button type="button" aria-pressed={pressed} ref={ref} onClick={toggle} />',
    '<div role="group" aria-label="History"><button type="button" aria-label="Undo" aria-haspopup="menu" onClick={openMenu}/><button type="button" aria-label="Redo" aria-haspopup="menu" onClick={openMenu}/></div>',
    '<button type="button" onClick={undefined}>Read-only example</button>',
    '<button type="button" onClick={null}>Read-only example</button>',
    '<button type="button" onClick>Read-only example</button>',
  ]) {
    for (const filename of [jsx, react]) {
      assert.equal(lint(view(body), filename).length, 0, body);
    }
  }
});

test('direct supported selection groups report a single diagnostic, including large groups', () => {
  const tabs = Array.from(
    { length: 250 },
    (_, value) =>
      `<button role="tab" type="button" key={${value}} id="tab-${value}" aria-controls="panel-${value}" aria-selected={active === ${value}} tabIndex={active === ${value} ? 0 : -1} onClick={() => select(${value})}>${value}</button>`,
  ).join('');
  for (const filename of [jsx, react]) {
    const messages = lint(
      view(`<div role="tablist" aria-label="Pages">${tabs}</div>`),
      filename,
    );
    assert.deepEqual(
      messages.map((message) => message.messageId),
      ['tabs'],
    );
    assert.equal(
      lint(
        view(
          '<button type="button" aria-pressed={some ? true : false} onClick={toggle}>Bold</button>',
        ),
        filename,
      )[0].messageId,
      'toggle',
    );
    assert.equal(
      lint(
        view(
          '<button type="button" role="switch" aria-label="Setting" aria-checked={checked} onClick={toggle} />',
        ),
        filename,
      )[0].messageId,
      'switch',
    );
  }
});
