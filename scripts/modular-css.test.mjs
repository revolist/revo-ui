import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from './bundle-size.mjs';
import { styleEntrypoints } from './style-entrypoints.mjs';

test('published CSS includes small opt-in base, calendar and dialog entrypoints alongside the aggregate', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(root, 'dist/package.json'), 'utf8'),
  );
  for (const name of styleEntrypoints) {
    assert.equal(
      manifest.exports[`./styles/${name}.css`],
      `./styles/${name}.css`,
    );
    assert(existsSync(resolve(root, 'dist/styles', `${name}.css`)));
  }
  assert.equal(manifest.exports['./styles.css'], './styles.css');
});

test('base CSS excludes heavyweight families while providing themed controls', () => {
  const css = readFileSync(resolve(root, 'dist/styles/base.css'), 'utf8');
  for (const selector of [
    '.rv-btn',
    '.rv-control',
    '.rv-checkbox',
    '[data-theme',
  ])
    assert(css.includes(selector), selector);
  for (const selector of [
    '.revo-calendar__header{',
    '.rv-dialog__surface{',
    '.rv-ai-prompt',
    '.rv-pdf-viewer__toolbar',
    '.rv-timeline-track__event',
  ])
    assert(!css.includes(selector), selector);
});

test('calendar CSS styles the dropdowns in the month and year caption', () => {
  const css = readFileSync(resolve(root, 'dist/styles/calendar.css'), 'utf8');
  for (const selector of [
    '.revo-calendar__caption',
    '.dropdown-arrow',
    '.revo-dropdown-menu{',
  ])
    assert(css.includes(selector), selector);
  assert.match(
    css,
    /\.revo-dropdown-menu \.dropdown-options\{[^}]*\blist-style:none[;}]/,
  );
});

test('timeline CSS includes the shared accordion without the rest of the field configurator', () => {
  const css = readFileSync(resolve(root, 'dist/styles/timeline.css'), 'utf8');
  assert(css.includes('.rv-collapsible-section'));
  assert(css.includes('.rv-configurator-summary'));
  assert(!css.includes('.rv-configurator-zone-heading'));
});
