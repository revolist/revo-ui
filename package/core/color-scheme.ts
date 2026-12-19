/**
 * Explicit colour-scheme ownership. By default a scheme comes from the
 * nearest `revo-grid` (its resolved Core theme) or a `data-rv-color-scheme`
 * scope. The library does not automatically read host markers or OS settings.
 */
import { composedAncestors } from './ancestors';

export type UiColorScheme = 'light' | 'dark';

export const UI_COLOR_SCHEME_ATTRIBUTE = 'data-rv-color-scheme';
const GRID_COLOR_SCHEME_ATTRIBUTE = 'data-rg-theme-scheme';
const OBSERVED_ATTRIBUTES = [
  GRID_COLOR_SCHEME_ATTRIBUTE,
  'theme',
  UI_COLOR_SCHEME_ATTRIBUTE,
];

function asScheme(value?: string | null): UiColorScheme | undefined {
  return value === 'light' || value === 'dark' ? value : undefined;
}

/**
 * Opts a host element into its existing dark-mode selector. Use a selector
 * driven by attributes on the host itself (for example `.dark` or
 * `[data-theme="dark"]`). A non-match selects light. The binding owns the Revo
 * UI marker until disposed, then restores its original value.
 */
export function bindHostColorScheme(
  host: Element,
  darkSelector: string,
): () => void {
  const original = host.getAttribute(UI_COLOR_SCHEME_ATTRIBUTE);
  const update = () => {
    const scheme = host.matches(darkSelector) ? 'dark' : 'light';
    if (host.getAttribute(UI_COLOR_SCHEME_ATTRIBUTE) !== scheme) {
      host.setAttribute(UI_COLOR_SCHEME_ATTRIBUTE, scheme);
    }
  };

  update();
  const Observer = host.ownerDocument.defaultView?.MutationObserver;
  const observer = Observer
    ? new Observer((changes) => {
        if (
          changes.some(
            ({ attributeName }) => attributeName !== UI_COLOR_SCHEME_ATTRIBUTE,
          )
        ) {
          update();
        }
      })
    : undefined;
  observer?.observe(host, { attributes: true });

  return () => {
    observer?.disconnect();
    if (original === null) {
      host.removeAttribute(UI_COLOR_SCHEME_ATTRIBUTE);
    } else {
      host.setAttribute(UI_COLOR_SCHEME_ATTRIBUTE, original);
    }
  };
}

/** Maps a grid theme name (`darkCompact`, `material`, ...) to its scheme. */
export function colorSchemeOfTheme(
  theme?: string | null,
): UiColorScheme | undefined {
  if (!theme || theme === 'auto') return undefined;
  return theme.toLowerCase().startsWith('dark') ? 'dark' : 'light';
}

function gridScheme(grid: Element): UiColorScheme {
  const resolved = asScheme(grid.getAttribute(GRID_COLOR_SCHEME_ATTRIBUTE));
  if (resolved) {
    return resolved;
  }
  // Match Core's legacy CSS-only theme convention before hydration.
  return grid.getAttribute('theme')?.includes('dark') ? 'dark' : 'light';
}

/** Nearest element that decides the scheme for `source`, if any. */
export function findColorSchemeOwner(
  source?: Element | null,
): Element | undefined {
  return composedAncestors(source).find(
    (node) =>
      node.localName === 'revo-grid' ||
      asScheme(node.getAttribute(UI_COLOR_SCHEME_ATTRIBUTE)) !== undefined,
  );
}

export function resolveColorScheme(source?: Element | null): UiColorScheme {
  const owner = findColorSchemeOwner(source);
  if (!owner) return 'light';
  if (owner.localName === 'revo-grid') return gridScheme(owner);
  return asScheme(owner.getAttribute(UI_COLOR_SCHEME_ATTRIBUTE)) ?? 'light';
}

/**
 * Gives a surface that leaves its opener's subtree (portal, top layer) the
 * opener's scheme, and keeps it in sync while the owner's attributes change.
 * `theme` pins the scheme from an explicit grid theme name instead; a scheme
 * the surface already declares is left alone.
 */
export function inheritColorScheme(
  source: Element | null | undefined,
  target: Element,
  theme?: string | null,
): () => void {
  const original = target.getAttribute(UI_COLOR_SCHEME_ATTRIBUTE);
  const pinned = colorSchemeOfTheme(theme);
  if (!pinned && asScheme(original)) return () => {};
  const update = () =>
    target.setAttribute(
      UI_COLOR_SCHEME_ATTRIBUTE,
      pinned ?? resolveColorScheme(source),
    );
  update();
  const view = target.ownerDocument.defaultView;
  const observer =
    !pinned && view?.MutationObserver
      ? new view.MutationObserver(update)
      : undefined;
  if (observer) {
    for (const ancestor of composedAncestors(source)) {
      if (ancestor === target) {
        continue;
      }
      observer.observe(ancestor, {
        attributes: true,
        attributeFilter: OBSERVED_ATTRIBUTES,
      });
    }
  }
  return () => {
    observer?.disconnect();
    if (original === null) target.removeAttribute(UI_COLOR_SCHEME_ATTRIBUTE);
    else target.setAttribute(UI_COLOR_SCHEME_ATTRIBUTE, original);
  };
}
