import { h } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Dialog, SearchInput } from '@revolist/ui/preact';
import pages from './pages.json';
import { controlPages, hasFamilyOverview } from './component-catalog-pages';
import documentation from './documentation.json';
import { examples, slug } from './example-source';
import {
  apiHref,
  componentHref,
  exampleHref,
  familyHref,
  frameworkHref,
  siteHref,
} from './routing';
import { searchEntries, type SearchEntry } from './global-search-index';
import type { ComponentApi } from './api-types';

const staticEntries: SearchEntry[] = [
  ...controlPages.map((page) => ({
    id: `control:${page.id}`,
    label: page.title,
    description: page.description,
    keywords: page.name,
    href: componentHref(page.id),
    kind: 'Component',
  })),
  ...pages.components
    .filter((family) => hasFamilyOverview(family.title, slug(family.title)))
    .map((family) => ({
      id: `family:${family.title}`,
      label: family.title,
      description: family.description,
      keywords: family.keywords,
      href: familyHref(family.title),
      kind: 'Components',
    })),
  ...examples
    .filter((example) => example.family)
    .map((example) => ({
      id: `example:${example.family}:${example.id}`,
      label: example.title,
      description: example.family!,
      href: exampleHref(example.family!, example.id),
      kind: 'Example',
    })),
  ...Object.entries(documentation).map(([id, doc]) => ({
    id: `doc:${id}`,
    label: doc.title,
    description: doc.description,
    keywords: `${doc.label} ${id === 'bundle-size' ? 'tree shaking tree shaking styles' : ''}`,
    href: frameworkHref(id),
    kind: 'Guide',
  })),
  ...pages.frameworks.map((name) => ({
    id: `framework:${name}`,
    label: `${name} integration`,
    description: 'Framework setup',
    href: frameworkHref(slug(name)),
    kind: 'Guide',
  })),
  {
    id: 'accessibility',
    label: 'Accessibility',
    description: 'Keyboard navigation and accessible controls',
    href: siteHref('accessibility/'),
    kind: 'Guide',
  },
  {
    id: 'customize',
    label: 'Customize components',
    description: 'Theme, colors and appearance',
    href: siteHref('customize/'),
    kind: 'Guide',
  },
];

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [api, setApi] = useState<ComponentApi[]>([]);
  const returnFocus = useRef<HTMLElement>();
  const list = useRef<HTMLDivElement>(null);
  const focusSearch = (element: HTMLInputElement | null) => {
    if (element)
      requestAnimationFrame(() => {
        if (element.isConnected) element.focus();
      });
  };
  useEffect(() => {
    if (!open || api.length) return;
    let mounted = true;
    import('virtual:component-api').then(({ default: data }) => {
      if (mounted) setApi(data);
    });
    return () => {
      mounted = false;
    };
  }, [open, api.length]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== 'k' ||
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.isComposing
      )
        return;
      if (
        !open &&
        document.querySelector(
          'dialog[open], [role="dialog"][aria-modal="true"]',
        )
      )
        return;
      event.preventDefault();
      if (!open)
        returnFocus.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : undefined;
      setOpen((value) => !value);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  useEffect(() => {
    if (!open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);
  const entries = useMemo(
    () => [
      ...staticEntries,
      ...api.map((item) => ({
        id: `api:${item.name}`,
        label: item.name,
        description: item.families.join(' · '),
        href: apiHref(item.name),
        kind: 'API',
      })),
    ],
    [api],
  );
  const results = useMemo(
    () => searchEntries(entries, query),
    [entries, query],
  );
  const selected = Math.min(active, Math.max(results.length - 1, 0));
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  const execute = (entry: SearchEntry) => {
    setOpen(false);
    location.href = entry.href;
  };
  return (
    <>
      {/* The name comes from content rather than aria-label so the visible
          shortcut hint is not read as a mismatched label (WCAG 2.5.3); the
          hidden copy names the icon-only trigger at narrow widths. */}
      <button
        class="global-search-trigger"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Meta+K Control+K"
        onClick={(event) => {
          returnFocus.current = event.currentTarget;
          setOpen(true);
        }}
      >
        <svg
          class="global-search-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span class="rv-visually-hidden">Search the site</span>
        <span class="global-search-label" aria-hidden="true">
          Search
        </span>
        <kbd class="global-search-shortcut" aria-hidden="true">
          {/Mac|iPhone|iPad|iPod/i.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
        </kbd>
      </button>
      <Dialog
        open={open}
        title="Search Revo UI"
        closeLabel="Close search"
        onClose={() => setOpen(false)}
        returnFocus={returnFocus.current}
        preset={{ className: 'global-search-dialog' }}
        footer={
          <p class="global-search-status" role="status">
            {results.length
              ? `${results.length === 12 ? 'Top ' : ''}${results.length} results`
              : 'No results found. Try another search.'}
          </p>
        }
      >
        <div class="global-search">
          <SearchInput
            aria-label="Search controls, examples, and guides"
            placeholder="Search controls, examples, and guides…"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="global-search-results"
            aria-expanded={results.length > 0}
            aria-activedescendant={
              results[selected] ? `global-search-option-${selected}` : undefined
            }
            inputRef={focusSearch}
            value={query}
            onValueChange={(value) => {
              setQuery(value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.isComposing) return;
              if (event.key === 'ArrowDown' && results.length) {
                event.preventDefault();
                setActive((selected + 1) % results.length);
              } else if (event.key === 'ArrowUp' && results.length) {
                event.preventDefault();
                setActive((selected - 1 + results.length) % results.length);
              } else if (event.key === 'Enter' && results[selected]) {
                event.preventDefault();
                execute(results[selected]);
              }
            }}
          />
          <div
            class="global-search-results"
            role="listbox"
            id="global-search-results"
            aria-label="Search results"
            ref={list}
          >
            {results.map((entry, index) => (
              <button
                id={`global-search-option-${index}`}
                type="button"
                role="option"
                aria-selected={index === selected}
                key={entry.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => execute(entry)}
              >
                <span>
                  <strong>{entry.label}</strong>
                  <small>{entry.description}</small>
                </span>
                <span class="global-search-kind">{entry.kind}</span>
              </button>
            ))}
          </div>
        </div>
      </Dialog>
    </>
  );
}
