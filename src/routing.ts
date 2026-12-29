import pages from './pages.json';
import componentAliases from './component-aliases.json';
import { controlPages, controlPageForExample } from './component-catalog-pages';
import { examples, slug } from './example-source';

const base = import.meta.env.BASE_URL === './' ? '/' : import.meta.env.BASE_URL;
const familyId = (id: string) => (id === 'buttons' ? 'button' : id);
export const siteHref = (path = '') => `${base}${path}`;
export const componentHref = (id: string) =>
  siteHref(`components/${familyId(id)}/`);
export const apiHref = (name = '') =>
  siteHref(`api/${name ? `${name.toLowerCase()}/` : ''}`);
export const frameworkHref = (id: string) => siteHref(`frameworks/${id}/`);

const families = new Set(pages.components.map((page) => slug(page.title)));
const controls = new Map(controlPages.map((page) => [page.id, page]));
const aliases = componentAliases as Record<string, string>;
export const familyHref = (family: string) => componentHref(slug(family));

function exampleOwner(id: string, family?: string) {
  const example =
    examples.find((item) => item.id === id && item.family === family) ??
    examples.find((item) => item.id === id && item.family);
  const ownerFamily = example?.family ?? family;
  if (ownerFamily) {
    return (
      controlPageForExample(ownerFamily, id)?.id ?? familyId(slug(ownerFamily))
    );
  }
  return controlPages.find((page) => page.examples.includes(id))?.id;
}

export function exampleHref(family: string, id: string) {
  const route = exampleOwner(id, family) ?? familyId(slug(family));
  return examplePath(route, `example-${id}`);
}

const pathParts = () =>
  location.pathname.slice(base.length).split('/').filter(Boolean);

export function pageKind() {
  const [kind] = pathParts();
  switch (kind) {
    case 'accessibility':
    case 'api':
    case 'frameworks':
    case 'customize':
      return kind;
    default:
      return 'components';
  }
}

export function currentRoute() {
  const [kind, id] = pathParts();
  if (kind === 'accessibility') {
    return id ? 'not-found' : '';
  }
  if (kind === 'api') {
    return id ?? '';
  }
  if (kind === 'components') {
    return id ?? 'components';
  }
  if (kind === 'frameworks') {
    return id ?? '';
  }
  if (kind === 'customize') {
    return '';
  }
  return kind ? 'not-found' : location.hash.slice(1);
}

function exampleId(hash: string) {
  if (hash.startsWith('example-')) {
    return hash.slice(8);
  }
  if (hash.startsWith('component/')) {
    return hash.slice(10);
  }
}

const examplePath = (id: string, anchor: string) =>
  `${componentHref(id)}#${anchor}`;

function componentTarget(id: string, legacyHash: boolean) {
  if (!legacyHash && controls.has(id)) {
    return [id];
  }
  return (Object.hasOwn(aliases, id) ? aliases[id] : id).split('#');
}

function componentRedirect(id: string, hash = '', legacyHash = false) {
  const control = controls.get(id);
  const [canonical, defaultAnchor = ''] = componentTarget(id, legacyHash);
  const anchor = hash || defaultAnchor;
  const example = exampleId(anchor);
  if (!example) {
    return anchor ? examplePath(canonical, anchor) : componentHref(canonical);
  }
  const owner = control?.examples.includes(example)
    ? id
    : exampleOwner(example, control?.family);
  return examplePath(owner ?? canonical, `example-${example}`);
}

const knownComponent = (id: string) =>
  controls.has(id) || families.has(id) || Object.hasOwn(aliases, id);

const frameworkAnchors = new Map([
  ['browser-cdn', 'javascript-cdn'],
  ['server-rendering', 'ssr'],
]);

function frameworkRedirect(hash: string, legacyQuery: boolean) {
  const destination = frameworkAnchors.get(hash);
  if (destination) {
    return frameworkHref(destination);
  }
  if (legacyQuery) {
    const framework = pages.frameworks.some((name) => slug(name) === hash);
    return framework ? frameworkHref(hash) : siteHref('frameworks/');
  }
}

function componentHashRedirect(hash: string) {
  if (hash === 'components') {
    return siteHref('components/');
  }
  if (knownComponent(hash)) {
    return componentRedirect(hash, '', true);
  }
  const example = exampleId(hash);
  const owner = example && exampleOwner(example);
  if (owner) {
    return examplePath(owner, `example-${example}`);
  }
}

function redirectTarget(
  kind: string,
  id: string,
  hash: string,
  page: string | null,
) {
  if (kind === 'colors' || page === 'colors') {
    return siteHref('customize/');
  }
  const legacyFramework = page === 'frameworks';
  if (legacyFramework || (kind === 'frameworks' && !id)) {
    return frameworkRedirect(hash, legacyFramework);
  }
  if (kind === 'components' && id && knownComponent(id)) {
    return componentRedirect(id, hash);
  }
  if (!kind || (kind === 'components' && !id)) {
    return componentHashRedirect(hash);
  }
}

/** Preserve published hash/query links without leaving duplicate indexable views. */
export function redirectLegacyRoute() {
  const redirect = () => {
    const [kind = '', id = ''] = pathParts();
    const query = new URLSearchParams(location.search);
    const page = query.get('page');
    const target = redirectTarget(kind, id, location.hash.slice(1), page);
    if (!target) {
      return false;
    }

    const url = new URL(target, location.origin);
    if (page === 'colors' || page === 'frameworks') {
      query.delete('page');
      url.search = query.toString();
    } else {
      url.search = location.search;
    }
    if (url.href === location.href) {
      return false;
    }
    location.replace(url.href);
    return true;
  };
  const redirected = redirect();
  window.addEventListener('hashchange', redirect);
  return redirected;
}
