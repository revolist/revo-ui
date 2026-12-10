// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import {
  colorSchemeOfTheme,
  inheritColorScheme,
  resolveColorScheme,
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

it('takes the scheme from the grid theme, data-color-scheme or a scope', () => {
  expect(
    resolveColorScheme(gridWithButton({ theme: 'darkCompact' }).button),
  ).toBe('dark');
  expect(
    resolveColorScheme(gridWithButton({ 'data-color-scheme': 'dark' }).button),
  ).toBe('dark');
  expect(
    resolveColorScheme(
      gridWithButton({ theme: 'darkMaterial', 'data-color-scheme': 'light' })
        .button,
    ),
  ).toBe('light');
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
