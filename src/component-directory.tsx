import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button, SearchInput } from '@revolist/ui/preact';
import { Select } from '@revolist/ui/select';
import pages from './pages.json';
import { componentHref } from './routing';
import { DirectoryPreview } from './directory-preview';
import './component-directory.css';

export type DirectoryEntry = {
  id: string;
  title: string;
  family: string;
  name?: string;
};

const featured = [
  'button',
  'metric-panel',
  'color-picker',
  'combobox',
  'date-picker',
  'dialog',
  'menu',
  'text-input',
];

function rank(id: string) {
  const index = featured.indexOf(id);
  return index < 0 ? featured.length : index;
}

const groups = new Map(
  pages.components.map((page) => [page.title, page.group]),
);
function category(entry: DirectoryEntry) {
  return groups.get(entry.family) ?? entry.family;
}

function matches(entry: DirectoryEntry, family: string, query: string) {
  if (family && category(entry) !== family) {
    return false;
  }
  const text = [entry.title, entry.name, category(entry)]
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

export function DirectoryGrid({ entries }: { entries: DirectoryEntry[] }) {
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('');
  const [sort, setSort] = useState('featured');
  const categories = [...new Set(entries.map(category))].sort();
  const results = entries
    .filter((entry) => matches(entry, family, query))
    .sort((a, b) => {
      const byName = a.title.localeCompare(b.title);
      if (sort === 'featured') {
        return rank(a.id) - rank(b.id) || byName;
      }
      return sort === 'ascending' ? byName : -byName;
    });
  return (
    <section class="directory">
      <h1>UI components</h1>
      <div class="directory-tools">
        <Select
          aria-label="Component category"
          value={family}
          onValueChange={setFamily}
        >
          <option value="">All components</option>
          {categories.map((label) => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
        </Select>
        <SearchInput
          aria-label="Search components"
          value={query}
          placeholder="Search components…"
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
        <span role="status">
          {results.length} {results.length === 1 ? 'result' : 'results'}
        </span>
        <Select
          aria-label="Sort components"
          value={sort}
          onValueChange={setSort}
        >
          <option value="featured">Featured first</option>
          <option value="ascending">Name A–Z</option>
          <option value="descending">Name Z–A</option>
        </Select>
      </div>
      <Cards
        results={results}
        reset={() => {
          setFamily('');
          setQuery('');
        }}
      />
    </section>
  );
}
function Cards({
  results,
  reset,
}: {
  results: DirectoryEntry[];
  reset: () => void;
}) {
  return (
    <nav class="directory-grid" aria-label="All components">
      {results.map((entry) => (
        <div class="directory-card" key={entry.id}>
          <a href={componentHref(entry.id)}>{entry.title}</a>
          <small>{category(entry)}</small>
          <DirectoryPreview entry={entry} />
        </div>
      ))}
      {!results.length && (
        <div class="directory-empty">
          No components found.
          <Button onClick={reset}>Clear filters</Button>
        </div>
      )}
    </nav>
  );
}
