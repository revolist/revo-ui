// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import {
  bindHostColorScheme,
  colorSchemeOfTheme,
  inheritColorScheme,
  resolveColorScheme,
  UI_COLOR_SCHEME_ATTRIBUTE,
} from './color-scheme';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('class');
  document.documentElement.removeAttribute('data-theme');
  vi.restoreAllMocks();
});

function gridWithButton(attributes: Record<string, string> = {}) {
  const grid = document.createElement('revo-grid');
  for (const [name, value] of Object.entries(attributes))
    grid.setAttribute(name, value);
  const button = document.createElement('button');
  grid.append(button);
  document.body.append(grid);
  return { grid, button };
}

it('ignores the OS preference and document-level dark markers', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    matches: true,
  } as MediaQueryList);
  document.documentElement.classList.add('dark');
  document.documentElement.dataset.theme = 'dark';
  const { button } = gridWithButton();
  expect(resolveColorScheme(button)).toBe('light');
  expect(resolveColorScheme(document.body)).toBe('light');
});

it('uses a legacy grid theme until Core resolves it, and respects explicit UI scopes', () => {
  expect(
    resolveColorScheme(gridWithButton({ theme: 'darkCompact' }).button),
  ).toBe('dark');
  expect(
    resolveColorScheme(gridWithButton({ theme: 'compact-dark' }).button),
  ).toBe('dark');
  const scope = document.createElement('section');
  scope.dataset.rvColorScheme = 'dark';
  const { grid, button } = gridWithButton();
  scope.append(grid);
  document.body.append(scope);
  // The nearest grid decides, even inside a dark scope.
  expect(resolveColorScheme(button)).toBe('light');
  expect(resolveColorScheme(scope)).toBe('dark');
  expect(colorSchemeOfTheme('auto')).toBeUndefined();
  expect(colorSchemeOfTheme('material')).toBe('light');
});

it('uses the resolved Core scheme for custom and legacy grid theme names', () => {
  const { grid, button } = gridWithButton({
    theme: 'twilight',
    'data-rg-theme-scheme': 'dark',
  });
  expect(resolveColorScheme(button)).toBe('dark');
  grid.setAttribute('theme', 'darkCompact');
  grid.setAttribute('data-rg-theme-scheme', 'light');
  expect(resolveColorScheme(button)).toBe('light');
});

it('updates an open portal when Core resolves the same theme name differently', async () => {
  const { grid, button } = gridWithButton({
    theme: 'twilight',
    'data-rg-theme-scheme': 'light',
  });
  const portal = document.createElement('div');
  const release = inheritColorScheme(button, portal);
  expect(portal.dataset.rvColorScheme).toBe('light');

  grid.setAttribute('data-rg-theme-scheme', 'dark');
  await flush();
  expect(portal.dataset.rvColorScheme).toBe('dark');

  release();
  expect(portal.hasAttribute('data-rv-color-scheme')).toBe(false);
});

it('copies the opener grid scheme onto a portal and follows theme changes', async () => {
  const { grid, button } = gridWithButton({ theme: 'compact' });
  const portal = document.createElement('div');
  document.body.append(portal);
  const release = inheritColorScheme(button, portal);
  expect(portal.dataset.rvColorScheme).toBe('light');
  grid.setAttribute('theme', 'darkCompact');
  await flush();
  expect(portal.dataset.rvColorScheme).toBe('dark');
  release();
  expect(portal.hasAttribute('data-rv-color-scheme')).toBe(false);
});

it('keeps a scheme the surface declares and honours a pinned theme', () => {
  const { button } = gridWithButton({ theme: 'darkCompact' });
  const declared = document.createElement('div');
  declared.dataset.rvColorScheme = 'light';
  inheritColorScheme(button, declared);
  expect(declared.dataset.rvColorScheme).toBe('light');
  const pinned = document.createElement('div');
  inheritColorScheme(button, pinned, 'compact');
  expect(pinned.dataset.rvColorScheme).toBe('light');
});

it('tracks ancestors that become the scheme owner while a portal is open', async () => {
  const outer = document.createElement('section');
  outer.dataset.rvColorScheme = 'light';
  const inner = document.createElement('section');
  inner.dataset.rvColorScheme = 'dark';
  outer.append(inner);
  document.body.append(outer);

  const popup = document.createElement('div');
  const release = inheritColorScheme(inner, popup);
  expect(popup.dataset.rvColorScheme).toBe('dark');
  inner.removeAttribute(UI_COLOR_SCHEME_ATTRIBUTE);
  await flush();
  expect(popup.dataset.rvColorScheme).toBe('light');
  outer.dataset.rvColorScheme = 'dark';
  await flush();
  expect(popup.dataset.rvColorScheme).toBe('dark');

  inner.dataset.rvColorScheme = 'light';
  await flush();
  expect(popup.dataset.rvColorScheme).toBe('light');
  release();
  expect(popup.hasAttribute(UI_COLOR_SCHEME_ATTRIBUTE)).toBe(false);
});

it('binds only the requested host and follows its class or data attribute', async () => {
  const host = document.createElement('section');
  host.className = 'dark';
  document.body.append(host);
  const stop = bindHostColorScheme(host, '.dark, [data-theme="dark"]');
  expect(resolveColorScheme(host)).toBe('dark');
  expect(resolveColorScheme(document.body)).toBe('light');

  host.classList.remove('dark');
  await flush();
  expect(resolveColorScheme(host)).toBe('light');

  host.dataset.theme = 'dark';
  await flush();
  expect(resolveColorScheme(host)).toBe('dark');

  stop();
  expect(host.hasAttribute(UI_COLOR_SCHEME_ATTRIBUTE)).toBe(false);
  host.classList.add('dark');
  await flush();
  expect(resolveColorScheme(host)).toBe('light');
});

it('restores a preexisting server marker without changing nested overrides', () => {
  const host = document.createElement('section');
  host.dataset.rvColorScheme = 'dark';
  const inner = document.createElement('section');
  inner.dataset.rvColorScheme = 'dark';
  host.append(inner);

  const stop = bindHostColorScheme(host, '.dark');
  expect(resolveColorScheme(host)).toBe('light');
  expect(resolveColorScheme(inner)).toBe('dark');
  stop();
  expect(resolveColorScheme(host)).toBe('dark');
});

it('does not replace the original scheme when the selector is invalid', () => {
  const host = document.createElement('section');
  host.dataset.rvColorScheme = 'dark';

  expect(() => bindHostColorScheme(host, '[')).toThrow();
  expect(resolveColorScheme(host)).toBe('dark');
});
