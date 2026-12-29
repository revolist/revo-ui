import { DirectoryGrid } from './component-directory';
import { GlobalSearch } from './global-search';
import {
  GlobalThemePanel,
  readGalleryTheme,
  saveGalleryTheme,
} from './global-theme';
import documentation from './documentation.json';
import { documentationPage } from './documentation';
import { accessibilityArticle } from './accessibility';
import { GallerySettings } from './gallery-settings';
import { ComponentContents } from './component-contents';
import {
  controlPages,
  controlPageForExample,
  controlPageForName,
  hasFamilyOverview,
  type ControlPage,
} from './component-catalog-pages';
import { RelatedControls } from './control-page-links';
import { ComponentPlayground } from './component-playground';
import { useCatalogMobileNavigation } from './catalog-mobile-navigation';
import { CatalogNavigationIcon } from './catalog-navigation-icons';
import { GalleryHome } from './home';
import {
  PublishedVersion,
  PublishedVersionProvider,
} from './published-version';
import { ApiReference, type ComponentApi } from './component-api';
import {
  ExampleCode,
  examples,
  slug,
  type ExampleSource,
} from './example-source';
import { SvgIcon } from '@revolist/ui/icons/icon';
import codeIcon from '@fortawesome/fontawesome-free/svgs/solid/code.svg?raw';
import arrowRightIcon from '@fortawesome/fontawesome-free/svgs/solid/arrow-right.svg?raw';
import {
  createContext,
  h,
  isValidElement,
  toChildArray,
  type ComponentChildren,
} from 'preact';
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
import {
  Button,
  DialogCloseButton,
  SearchInput,
  Toolbar,
} from '@revolist/ui/preact';

import pages from './pages.json';
import {
  currentRoute,
  apiHref,
  componentHref,
  exampleHref,
  familyHref,
  frameworkHref,
  siteHref,
} from './routing';
const families = pages.components;
const familyLabel = (title: string) =>
  title === 'Formatting controls' ? 'Typography controls' : title;
const nativeGalleryControls = [
  { name: 'CalendarNavigator', families: ['Calendar and dates'] },
  { name: 'AppearanceConfigurator', families: ['Field configurators'] },
  { name: 'FieldGroup', families: ['Field configurators'] },
  { name: 'BenchmarkCard', families: ['Layout'] },
  { name: 'MetricProgressRow', families: ['Layout'] },
  { name: 'RecordNavigation', families: ['Layout'] },
];
const groups = [
  'Buttons',
  'Selection',
  'Inputs',
  'Dropdowns & pickers',
  'Dates & time',
  'Menus & toolbars',
  'Navigation',
  'Overlays',
  'Feedback',
  'Layout & panels',
  'Dashboard',
  'Data & charts',
  'Content & files',
  'Collaboration',
  'AI',
];
const documentationEntries = (category: string) =>
  Object.entries(documentation)
    .filter(([, doc]) => doc.category === category)
    .map(([id, doc]) => ({ id, label: doc.label, href: frameworkHref(id) }));
const documentationGroups = [
  {
    title: 'Essentials',
    entries: [
      { id: '', label: 'Getting started', href: siteHref('frameworks/') },
      ...documentationEntries('Essentials'),
      {
        id: 'customize-workspace',
        label: 'Customize components',
        href: siteHref('customize/'),
      },
      {
        id: 'accessibility',
        label: 'Accessibility',
        href: siteHref('accessibility/'),
      },
    ],
  },
  {
    title: 'Framework adapters',
    entries: pages.frameworks.map((name) => {
      const id = name.toLowerCase().replaceAll(' ', '-');
      return { id, label: name, href: frameworkHref(id) };
    }),
  },
  ...['Server rendering', 'Integrations'].map((title) => ({
    title,
    entries: documentationEntries(title),
  })),
];
const Route = createContext('');
const ActiveControlPage = createContext<ControlPage | undefined>(undefined);
export const sectionId = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const componentLabel = (value: string) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
function sidebarControlLabel(family: string, name: string) {
  if (name === 'TemporalPicker')
    return family === 'Time pickers' ? 'Time Picker' : 'Date & Time Picker';
  return componentLabel(name);
}
const normalizeSearch = (value: string) =>
  value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
function distinctFamilyLabel(label: string, controls: ControlPage[]) {
  const match = controls.some(
    (entry) => normalizeSearch(entry.title) === normalizeSearch(label),
  );
  return match ? `${label} overview` : label;
}

/** Prefer the control's own example; related components without one open their family. */
const componentExampleHref = (family: string, name: string) => {
  const candidates = examples.filter((example) => example.family === family);
  const exact = candidates.find(
    (example) => normalizeSearch(example.title) === normalizeSearch(name),
  );
  const usingControl = candidates.filter((example) =>
    [...example.code.matchAll(/<([A-Z][A-Za-z0-9.]*)/g)].some(
      (match) => match[1] === name,
    ),
  );
  const relevant = usingControl.find((example) =>
    normalizeSearch(example.title)
      .split(' ')
      .some(
        (word) => word.length >= 4 && normalizeSearch(name).startsWith(word),
      ),
  );
  const example = exact ?? relevant ?? usingControl[0];
  const href = componentHref(sectionId(family));
  return example ? `${href}#example-${example.id}` : null;
};

type GalleryControl = { name: string; families: string[] };
type GroupedControl = { name: string; href: string; aliases: string[] };

function dedicatedNavigationLinks({
  controls,
  grouped,
  active,
  matches,
}: {
  controls: ControlPage[];
  grouped: GroupedControl[];
  active: string;
  matches: (text: string) => boolean;
}) {
  const aliasesByName = new Map(
    grouped.flatMap((item) =>
      item.aliases.map((name) => [name, item.aliases] as const),
    ),
  );
  return controls.flatMap((entry) => {
    const aliases = aliasesByName.get(entry.name);
    if (
      !matches(entry.title) &&
      !matches(entry.name) &&
      !entry.playgrounds?.some(
        (playground) => matches(playground.title) || matches(playground.name),
      ) &&
      !aliases?.some(matches)
    ) {
      return [];
    }
    return [
      {
        label: entry.title,
        href: componentHref(entry.id),
        family: entry.family,
        aliases,
        component: entry.name,
        current: active === entry.id,
      },
    ];
  });
}

function ownsDedicatedRoute(family: string, item: GroupedControl) {
  const example = item.href.split('#example-')[1];
  return (
    controlPageForExample(family, example) ||
    item.aliases.some((name) => controlPageForName(name, family))
  );
}

const exampleLabels = createContext<Record<string, string>>({});
function groupFamilyControls(family: string, controls: GalleryControl[]) {
  const grouped = new Map<string, GroupedControl>();
  // Prefer a plural composition over its singular building block.
  // Both names remain searchable even when examples use different anchors.
  const familyItems = controls
    .filter(
      (entry) =>
        entry.families.includes(family) &&
        !(family === 'Formatting controls' && entry.name === 'FilterBadge') &&
        !(
          family === 'Dialogs and floating surfaces' &&
          componentExampleHref(family, entry.name)?.endsWith(
            '#example-editable-dialog-and-standard-footer',
          )
        ) &&
        !(family === 'Tabs and lists' && entry.name === 'TabPanel') &&
        !(
          family === 'Field configurators' &&
          componentExampleHref(family, entry.name)?.endsWith(
            '#example-selectable-measures',
          )
        ) &&
        !(
          ['Date and time fields', 'Time pickers'].includes(family) &&
          entry.name === 'DateTimeField'
        ) &&
        !(family === 'Weekly time grid' && entry.name === 'TimeGrid') &&
        !(family === 'Tooltip' && entry.name === 'ControlTooltip') &&
        !(family === 'Assignee field' && entry.name === 'AssigneePicker') &&
        !(
          family === 'Activity messages' &&
          ['ActivityMessage', 'ActivityTimeline'].includes(entry.name)
        ) &&
        ![
          'SvgButton',
          'SvgIcon',
          'EditorList',
          'Tabs',
          'DurationDraft',
          'DurationField',
          'FieldIcon',
          'FieldRow',
          'Input',
          'Chip',
          'DialogBody',
        ].includes(entry.name) &&
        componentExampleHref(family, entry.name),
    )
    .sort((a, b) => b.name.length - a.name.length);
  const names = new Set(familyItems.map((item) => item.name));
  const compositionRoots = familyItems
    .map((item) => item.name)
    .filter((name) => names.has(`${name}s`));
  for (const item of familyItems) {
    const href = componentExampleHref(family, item.name)!;
    const related = [...grouped.values()].find((group) =>
      compositionRoots.some(
        (root) =>
          item.name.startsWith(root) &&
          group.aliases.some((name) => name.startsWith(root)),
      ),
    );
    const current =
      related ?? [...grouped.values()].find((group) => group.href === href);
    if (!current) {
      grouped.set(item.name, {
        name: item.name,
        href,
        aliases: [item.name],
      });
      continue;
    }
    current.aliases.push(item.name);
    const composition = compositionRoots.find((root) =>
      current.aliases.includes(`${root}s`),
    );
    if (composition) {
      current.name = `${composition}s`;
      current.href = componentExampleHref(family, current.name)!;
      continue;
    }
    const example = examples.find(
      (entry) =>
        entry.family === family && href.endsWith(`#example-${entry.id}`),
    );
    const target = example
      ? normalizeSearch(example.title)
      : normalizeSearch(family);
    const score = (name: string) =>
      (family === 'Field configurators' && name === 'FieldGroup' ? 2000 : 0) +
      (normalizeSearch(name) === target ? 1000 : 0) -
      name.length;
    if (current.name === `${item.name}s`) continue;
    if (
      item.name === `${current.name}s` ||
      score(item.name) > score(current.name)
    )
      current.name = item.name;
  }
  return grouped;
}
const matchesExample = (example: (typeof examples)[number], query: string) => {
  const componentNames = [...example.code.matchAll(/<([A-Z][A-Za-z0-9.]*)/g)]
    .map((match) => match[1])
    .join(' ');
  return normalizeSearch(`${example.title} ${componentNames}`).includes(query);
};
const matches = (family: (typeof families)[number], query: string) =>
  normalizeSearch(
    `${family.title} ${familyLabel(family.title)} ${family.description} ${family.keywords}`,
  ).includes(query) ||
  examples.some(
    (example) =>
      example.family === family.title && matchesExample(example, query),
  );

export function Section({
  title,
  children,
  columns,
}: {
  title: string;
  children: ComponentChildren;
  /** Explicit count for examples composed inside a child component. */
  columns?: number;
}) {
  const route = useContext(Route);
  const controlPage = useContext(ActiveControlPage);
  if (
    route &&
    route !== 'components' &&
    !route.startsWith('component/') &&
    route !== sectionId(title)
  )
    return null;
  if (route.startsWith('component/')) {
    const selected = examples.find((item) => `component/${item.id}` === route);
    if (selected?.family && selected.family !== title) return null;
  }
  const family = families.find((family) => family.title === title)!;
  const id = sectionId(title);
  const specimens = controlPage?.playgrounds
    ? controlPage.playgrounds.map((playground) => {
        const example = examples.find(
          (item) => item.id === playground.id && item.family === title,
        );
        return (
          example && (
            <Example key={playground.id} title={example.title}>
              {null}
            </Example>
          )
        );
      })
    : children;
  const cardCount =
    toChildArray(specimens).filter(
      (child) => isValidElement(child) && child.type === Example,
    ).length || 3;
  return (
    <section id={id} class="catalog-section" aria-labelledby={`${id}-title`}>
      <div class="catalog-section-heading">
        <div>
          <h2 id={`${id}-title`}>{familyLabel(title)}</h2>
          <p>{family.description}</p>
        </div>
        <a
          class="catalog-anchor"
          href={componentHref(id)}
          aria-label={`Link to ${title}`}
        >
          ↗
        </a>
      </div>
      <div
        class="examples"
        style={{ '--catalog-columns': Math.min(3, columns ?? cardCount) }}
      >
        {specimens}
      </div>
      <ApiReference family={title} component={controlPage} />
    </section>
  );
}

function specimenHref(
  example: (typeof examples)[number] | undefined,
  title: string,
) {
  if (example && /^(colors|built-in-palettes)\.tsx$/.test(example.file)) {
    return siteHref('customize/');
  }
  if (example?.family) {
    return exampleHref(example.family, example.id);
  }
  return familyHref(title);
}

export function Example({
  title,
  children,
  wide = false,
  usage,
  fullSource,
}: {
  title: string;
  children: ComponentChildren;
  wide?: boolean;
  usage?: string;
  fullSource?: ExampleSource;
}) {
  const labels = useContext(exampleLabels);
  const [expanded, setExpanded] = useState(false);
  const example = examples.find((item) => item.title === title);
  const displayTitle = example?.family
    ? (labels[`${example.family}#${example.id}`] ?? title)
    : title;
  const controlPage = useContext(ActiveControlPage);
  if (controlPage && !controlPage.examples.includes(slug(title))) {
    return null;
  }
  const href = specimenHref(example, title);
  const playground = controlPage?.playgrounds?.find(
    (item) => item.id === slug(title),
  );
  return (
    <div
      id={`example-${slug(title)}`}
      class={`catalog-example${wide || playground ? ' catalog-example--wide' : ''}`}
    >
      <div class="catalog-example-heading">
        <h3>
          <a href={href}>{playground?.title ?? displayTitle}</a>
        </h3>
        {example && !playground && (
          <Button
            variant="ghost"
            size="compact"
            aria-expanded={expanded}
            aria-controls={`code-${example.id}`}
            onClick={() => setExpanded(!expanded)}
          >
            <SvgIcon svg={codeIcon} size={13} />
            {expanded ? 'Collapse code' : 'View code'}
          </Button>
        )}
      </div>
      {playground ? (
        <ComponentPlayground
          key={playground.id}
          page={playground}
          label={playground.title + ' playground'}
        />
      ) : (
        <div class="catalog-specimen">{children}</div>
      )}
      {example && !playground && (
        <ExampleCode
          example={example}
          expanded={expanded}
          usage={usage}
          fullSource={fullSource}
        />
      )}
    </div>
  );
}

function ComponentIntro({
  family,
  controlPage,
}: {
  family: (typeof families)[number];
  controlPage?: ControlPage;
}) {
  const title = controlPage?.title ?? familyLabel(family.title);
  const api = controlPage?.playgrounds
    ? `#${sectionId(family.title)}-api`
    : controlPage
      ? apiHref(controlPage.name)
      : `${siteHref('api/')}?family=${encodeURIComponent(family.title)}`;
  return (
    <div class="component-intro">
      <nav aria-label="Breadcrumb">
        <a href={siteHref('components/')}>Components</a>
        <svg
          class="component-breadcrumb-chevron"
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <path d="m6 4 4 4-4 4" />
        </svg>
        <span aria-current={controlPage ? undefined : 'page'}>
          {family.group}
        </span>
        {controlPage && (
          <>
            <svg
              class="component-breadcrumb-chevron"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path d="m6 4 4 4-4 4" />
            </svg>
            <span aria-current="page">{title}</span>
          </>
        )}
      </nav>
      <div class="component-title">
        <h1>{title}</h1>
        <Button href={api} size="compact" className="component-api-link">
          API reference
          <SvgIcon svg={arrowRightIcon} size={11} />
        </Button>
      </div>
      <p>{controlPage?.description ?? family.description}</p>
    </div>
  );
}

function ComponentDirectory() {
  const entries = families.flatMap((family) => {
    const id = sectionId(family.title);
    const controls = controlPages.filter(
      (entry) => entry.family === family.title,
    );
    if (!hasFamilyOverview(family.title, id)) {
      return controls;
    }
    const overview = {
      id,
      family: family.title,
      title: distinctFamilyLabel(familyLabel(family.title), controls),
      description: family.description,
      name: undefined,
    };
    return [overview, ...controls];
  });
  return <DirectoryGrid entries={entries} />;
}

export function CatalogShell({
  children,
  page = 'components',
  theme,
  rtl,
  onThemeChange,
  onRtlChange,
}: {
  children: ComponentChildren;
  page?: 'components' | 'customize' | 'frameworks' | 'api' | 'accessibility';
  theme: string;
  rtl: boolean;
  onThemeChange: (value: string) => void;
  onRtlChange: (value: boolean) => void;
}) {
  const {
    open: mobileOpen,
    setOpen: setMobileOpen,
    close: closeNavigation,
    button: browseComponents,
  } = useCatalogMobileNavigation();
  const [themeOpen, setThemeOpen] = useState(false);
  const [galleryTheme, setGalleryTheme] = useState(readGalleryTheme);
  const defaultStyle = page === 'components' ? 'compact' : 'standard';
  useEffect(() => {
    const style = document.documentElement.style;
    if (galleryTheme.radius === undefined)
      style.removeProperty('--rv-gallery-preview-radius');
    else
      style.setProperty(
        '--rv-gallery-preview-radius',
        `${galleryTheme.radius}px`,
      );
    return () => style.removeProperty('--rv-gallery-preview-radius');
  }, [galleryTheme.radius]);
  useEffect(() => {
    const style = document.documentElement.style;
    if (galleryTheme.accent)
      style.setProperty('--rv-gallery-preview-accent', galleryTheme.accent);
    else style.removeProperty('--rv-gallery-preview-accent');
    return () => style.removeProperty('--rv-gallery-preview-accent');
  }, [galleryTheme.accent]);
  const customizeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!themeOpen) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setThemeOpen(false);
        customizeButton.current?.focus();
      }
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [themeOpen]);
  const componentSidebar = useRef<HTMLElement>(null);
  const [motion, setMotion] = useState('system');
  const content = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [groupExpansion, setGroupExpansion] = useState<
    Record<string, { open: boolean; route: string }>
  >({});
  const [collapsedSearchGroups, setCollapsedSearchGroups] = useState<
    Record<string, boolean>
  >({});
  const [apiComponents, setApiComponents] = useState<ComponentApi[]>([]);
  useEffect(() => {
    if (page === 'components')
      import('virtual:component-api').then(({ default: api }) =>
        setApiComponents(api),
      );
  }, [page]);
  const [active, setActive] = useState(currentRoute());
  const [anchor, setAnchor] = useState(location.hash);
  const [activeControl, setActiveControl] = useState<string | null>(
    history.state?.galleryComponent ?? null,
  );
  useEffect(() => {
    const update = () => {
      setActive(currentRoute());
      setAnchor(location.hash);
      setActiveControl(history.state?.galleryComponent ?? null);
      setMobileOpen(false);
      if (
        location.hash &&
        (location.pathname.includes('/components/') ||
          page === 'api' ||
          page === 'accessibility' ||
          page === 'frameworks')
      )
        return;
      if (location.hash === '#frameworks')
        requestAnimationFrame(() =>
          document
            .getElementById('frameworks')
            ?.scrollIntoView({ behavior: 'smooth' }),
        );
      else window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, []);
  const controlPage =
    page === 'components'
      ? controlPages.find((entry) => entry.id === active)
      : undefined;
  const knownRoute =
    page === 'api' ||
    !!controlPage ||
    (page === 'frameworks' &&
      (!active ||
        pages.frameworks.some((name) => sectionId(name) === active) ||
        !!documentationPage(active))) ||
    !active ||
    active === 'components' ||
    families.some((family) => sectionId(family.title) === active) ||
    examples.some((item) => `component/${item.id}` === active);
  const home = page === 'components' && (!active || active === 'frameworks');
  const selectedExample = active.startsWith('component/')
    ? examples.find((item) => item.id === active.slice(10))
    : undefined;
  const component = families.find((family) => {
    if (controlPage) {
      return family.title === controlPage.family;
    }
    return (
      sectionId(family.title) === active ||
      family.title === selectedExample?.family
    );
  });
  const params = new URLSearchParams(location.search);
  const included = params.getAll('section'),
    excluded = params.getAll('exclude');
  const inScope = (title: string) =>
    (!included.length || included.includes(sectionId(title))) &&
    !excluded.includes(sectionId(title));
  const scopedChildren = toChildArray(children).filter((child) => {
    if (!isValidElement(child) || child.type !== Section) return true;
    return (
      'title' in child.props &&
      typeof child.props.title === 'string' &&
      inScope(child.props.title)
    );
  });
  const normalizedQuery = normalizeSearch(query);
  const { controls, controlsByFamily, labels } = useMemo(() => {
    const controls = [
      ...apiComponents.map(({ name, families }) => ({ name, families })),
      ...nativeGalleryControls.filter(
        (item) => !apiComponents.some((entry) => entry.name === item.name),
      ),
    ];
    const controlsByFamily = new Map(
      families.map(({ title }) => [
        title,
        [...groupFamilyControls(title, controls).values()],
      ]),
    );
    const labels: Record<string, string> = {};
    for (const [family, items] of controlsByFamily) {
      for (const item of items) {
        const id = item.href.split('#example-')[1];
        if (id) labels[`${family}#${id}`] = componentLabel(item.name);
      }
    }
    return { controls, controlsByFamily, labels };
  }, [apiComponents]);
  const anchoredControls =
    (component && controlsByFamily.get(component.title)) ?? [];
  const matchingControls = anchor
    ? anchoredControls.filter((item) => item.href.endsWith(anchor))
    : [];
  const selectedControl =
    matchingControls.find((item) => item.name === activeControl) ??
    matchingControls[0];
  const control = controlPage?.name ?? selectedControl?.name ?? '';
  const playground =
    controlPage?.playgrounds || component?.title === 'Dashboard'
      ? undefined
      : (controlPage ?? controlPageForName(control));
  useEffect(() => {
    const previewAnchor = history.state?.galleryPlayground;
    if (!anchor || page !== 'components' || anchor === previewAnchor) {
      return;
    }
    const frame = requestAnimationFrame(() =>
      document
        .getElementById(decodeURIComponent(anchor.slice(1)))
        ?.scrollIntoView({ block: 'start' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [active, anchor, page, playground]);
  const matchesQuery = (text: string) =>
    normalizeSearch(text).includes(normalizedQuery);
  const visible = families.filter(
    (family) =>
      inScope(family.title) &&
      (matchesQuery(family.group) ||
        matches(family, normalizedQuery) ||
        controlPages.some(
          (entry) =>
            entry.family === family.title &&
            (matchesQuery(entry.title) || matchesQuery(entry.name)),
        ) ||
        controls.some(
          (item) =>
            item.families.includes(family.title) &&
            (matchesQuery(item.name) ||
              matchesQuery(sidebarControlLabel(family.title, item.name))),
        )),
  );
  useLayoutEffect(() => {
    const sidebar = componentSidebar.current;
    if (!sidebar || query) return;
    const selected = sidebar.querySelector<HTMLElement>(
      '[aria-current="location"]',
    );
    if (!selected) return;
    const nav = sidebar.querySelector<HTMLElement>('nav');
    const scroller =
      nav &&
      /(auto|scroll)/.test(getComputedStyle(nav).overflowY) &&
      nav.scrollHeight > nav.clientHeight
        ? nav
        : sidebar;
    const box = scroller.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    const sticky =
      scroller === sidebar
        ? (sidebar.querySelector<HTMLElement>('.catalog-navigation-tools')
            ?.offsetHeight ?? 0)
        : 0;
    if (item.top < box.top + sticky || item.bottom > box.bottom)
      scroller.scrollTop += item.top - box.top - sticky - 12;
  }, [active, anchor, activeControl, apiComponents.length, mobileOpen, query]);
  const frameworkName =
    page === 'frameworks'
      ? pages.frameworks.find((name) => sectionId(name) === active)
      : undefined;
  useEffect(() => {
    const doc = page === 'frameworks' ? documentationPage(active) : undefined;
    const title = doc
      ? `${doc.seoTitle} · Revo UI`
      : page === 'accessibility'
        ? accessibilityArticle.title
        : home
          ? 'Revo UI — Components for Data-Rich Applications'
          : `${controlPage?.title ?? component?.title ?? (page === 'frameworks' ? (frameworkName ? `${frameworkName} UI components and integration` : 'Getting started') : page === 'customize' ? 'Customize components' : 'UI components')} · Revo UI`;
    document.title = title;
    document
      .querySelector('meta[property="og:type"]')
      ?.setAttribute(
        'content',
        page === 'accessibility' ||
          (page === 'frameworks' && knownRoute && !!active)
          ? 'article'
          : 'website',
      );
    const description = doc
      ? doc.description
      : page === 'accessibility'
        ? accessibilityArticle.description
        : frameworkName
          ? `Integrate Revo UI components with ${frameworkName}. Start with a small typed example, then follow the linked SSR, styling and bundle-size guides.`
          : home
            ? 'Build data-rich applications with charts, AI chat, PDF viewing, timelines and date controls for React, Vue, Angular, Svelte, Preact and TypeScript.'
            : (controlPage?.description ??
              component?.description ??
              (page === 'customize'
                ? 'Create and share reusable component presets with live previews.'
                : page === 'frameworks'
                  ? 'Integrate Revo UI with React, Vue, Angular, Svelte, Preact, or vanilla TypeScript. Follow installation and usage guides for your stack.'
                  : 'Browse Revo UI controls, pickers, layouts, and compositions with interactive variants and formatted usage examples.'));
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', description);
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute('content', title);
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute('content', description);
    document
      .querySelector('meta[name="twitter:title"]')
      ?.setAttribute('content', title);
    document
      .querySelector('meta[name="twitter:description"]')
      ?.setAttribute('content', description);
    let canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = `https://ui.rv-grid.com${location.pathname}`;
    document
      .querySelector('meta[property="og:url"]')
      ?.setAttribute('content', canonical.href);
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute(
        'content',
        home || knownRoute
          ? 'index, follow, max-image-preview:large'
          : 'noindex, follow',
      );
    document.getElementById('documentation-schema')?.remove();
    if (
      page === 'frameworks' &&
      active &&
      knownRoute &&
      (doc || frameworkName)
    ) {
      const structured = document.createElement('script');
      structured.id = 'documentation-schema';
      structured.type = 'application/ld+json';
      structured.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'TechArticle',
            '@id': `${canonical.href}#article`,
            url: canonical.href,
            headline: doc?.title ?? `${frameworkName} integration`,
            description,
            inLanguage: 'en',
            mainEntityOfPage: canonical.href,
            articleSection: doc?.category ?? 'Framework adapters',
            author: {
              '@type': 'Organization',
              name: 'Revo UI team',
              url: 'https://github.com/revolist/revo-ui',
            },
            publisher: {
              '@type': 'Organization',
              name: 'Revolist',
              url: 'https://ui.rv-grid.com/',
            },
            image: 'https://ui.rv-grid.com/og-image.png',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Docs',
                item: `https://ui.rv-grid.com${siteHref('frameworks/')}`,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: doc?.label ?? frameworkName,
                item: canonical.href,
              },
            ],
          },
        ],
      });
      document.head.append(structured);
    }
    document.getElementById('accessibility-article-schema')?.remove();
    if (page === 'accessibility' && knownRoute) {
      const structured = document.createElement('script');
      structured.id = 'accessibility-article-schema';
      structured.type = 'application/ld+json';
      structured.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        '@id': `${canonical.href}#article`,
        url: canonical.href,
        headline: accessibilityArticle.headline,
        description: accessibilityArticle.description,
        datePublished: accessibilityArticle.published,
        dateModified: accessibilityArticle.published,
        inLanguage: 'en',
        mainEntityOfPage: canonical.href,
        author: {
          '@type': 'Organization',
          name: 'Revo UI team',
          url: 'https://github.com/revolist/revo-ui',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Revolist',
          url: 'https://ui.rv-grid.com/',
        },
        image: 'https://ui.rv-grid.com/og-image.png',
      });
      document.head.append(structured);
    }
  }, [active, home, page, component?.title, controlPage]);
  return (
    <PublishedVersionProvider>
      <div
        class="rv-ui catalog"
        dir={rtl ? 'rtl' : 'ltr'}
        data-rv-style={galleryTheme.style ?? 'standard'}
        data-custom-accent={galleryTheme.accent ? '' : undefined}
        data-custom-radius={galleryTheme.radius !== undefined ? '' : undefined}
        style={{
          ...(galleryTheme.accent
            ? {
                '--rv-ui-accent': galleryTheme.accent,
                '--gallery-accent-fg': [
                  '#0891b2',
                  '#059669',
                  '#65a30d',
                  '#d97706',
                ].includes(galleryTheme.accent)
                  ? '#111'
                  : '#fff',
              }
            : {}),
          ...(galleryTheme.radius !== undefined
            ? {
                '--rv-ui-radius': `${galleryTheme.radius}px`,
                '--rv-control-radius': `${galleryTheme.radius}px`,
                '--rv-ui-checkbox-radius': `${galleryTheme.radius / 2}px`,
              }
            : {}),
        }}
      >
        <a
          class="catalog-skip"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById('components')?.focus();
          }}
          href={page === 'customize' ? '#customize-title' : '#components'}
        >
          {page === 'accessibility'
            ? 'Skip to accessibility guide'
            : page === 'customize'
              ? 'Skip to customization'
              : 'Skip to components'}
        </a>
        <header class="catalog-topbar">
          <div class="catalog-topbar-inner">
            {page === 'components' && !home && browseComponents}
            <a href={siteHref()} class="catalog-title">
              <img
                class="catalog-logo"
                src={siteHref('logo-mark.svg')}
                alt=""
                aria-hidden="true"
                width={24}
                height={24}
              />
              <span class="catalog-wordmark">
                Revo<span>UI</span>
              </span>
              <PublishedVersion />
            </a>
            <nav class="catalog-pages" aria-label="Library pages">
              <a href={siteHref()} aria-current={home ? 'page' : undefined}>
                Overview
              </a>
              <a
                href={componentHref('button')}
                aria-current={
                  !home && page === 'components' ? 'page' : undefined
                }
              >
                Components
              </a>
              <a
                href={siteHref('frameworks/')}
                aria-current={
                  page === 'frameworks' || page === 'accessibility'
                    ? 'page'
                    : undefined
                }
              >
                Docs
              </a>
              <a
                href={siteHref('api/')}
                aria-current={page === 'api' ? 'page' : undefined}
              >
                API
              </a>
              <button
                ref={customizeButton}
                class="catalog-customize-trigger"
                type="button"
                aria-expanded={themeOpen}
                aria-controls="global-theme-panel"
                onClick={() => setThemeOpen(!themeOpen)}
              >
                Customize
              </button>
            </nav>
            <GlobalSearch />
            <GallerySettings>
              <Toolbar label="Gallery settings">
                <a
                  class="rv-btn rv-btn-ghost rv-btn-icon catalog-github-link"
                  href="https://github.com/revolist/revo-ui"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Revo UI on GitHub"
                  title="Revo UI on GitHub"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 .75a11.25 11.25 0 0 0-3.558 21.923c.563.104.769-.244.769-.543v-2.098c-3.13.68-3.79-1.33-3.79-1.33-.512-1.3-1.25-1.646-1.25-1.646-1.022-.699.078-.685.078-.685 1.13.08 1.725 1.16 1.725 1.16 1.005 1.722 2.636 1.224 3.279.936.102-.728.394-1.224.716-1.506-2.5-.284-5.128-1.25-5.128-5.562 0-1.23.44-2.233 1.16-3.021-.117-.285-.503-1.43.11-2.98 0 0 .946-.303 3.094 1.154A10.79 10.79 0 0 1 12 6.174c.956.005 1.919.129 2.818.378 2.147-1.457 3.09-1.154 3.09-1.154.616 1.55.23 2.695.113 2.98.722.788 1.158 1.791 1.158 3.021 0 4.324-2.633 5.275-5.14 5.554.404.35.764 1.04.764 2.097v3.08c0 .302.203.652.774.542A11.25 11.25 0 0 0 12 .75Z" />
                  </svg>
                </a>
                <Button
                  className="rv-btn-icon"
                  variant="ghost"
                  aria-label="Theme"
                  title={
                    theme === 'dark'
                      ? 'Switch to light theme'
                      : 'Switch to dark theme'
                  }
                  aria-pressed={theme === 'dark'}
                  onClick={() => {
                    const next = theme === 'dark' ? 'light' : 'dark';
                    onThemeChange(next);
                    document.documentElement.dataset.theme = next;
                    document.documentElement.dataset.rvColorScheme = next;
                    try {
                      localStorage.setItem('revo-ui-theme', next);
                    } catch {
                      // Keep theme changes usable when storage is blocked or full.
                    }
                  }}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    {theme === 'dark' ? (
                      <>
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                      </>
                    ) : (
                      <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
                    )}
                  </svg>
                </Button>
              </Toolbar>
            </GallerySettings>
          </div>
          {themeOpen && (
            <GlobalThemePanel
              value={galleryTheme}
              defaultStyle={defaultStyle}
              onChange={(value) => {
                setGalleryTheme(value);
                saveGalleryTheme(value);
              }}
              motion={motion !== 'off'}
              onMotionChange={(enabled) => {
                setMotion(enabled ? 'system' : 'off');
                if (enabled)
                  document.documentElement.removeAttribute('data-rv-ui-motion');
                else
                  document.documentElement.setAttribute(
                    'data-rv-ui-motion',
                    'off',
                  );
              }}
              rtl={rtl}
              onRtlChange={onRtlChange}
            />
          )}
        </header>
        <main
          id="components"
          data-rv-style={galleryTheme.style ? undefined : defaultStyle}
          class={`catalog-workspace${page === 'api' ? ' catalog-workspace--api' : ''}${page === 'customize' || page === 'accessibility' ? ' catalog-workspace--colors' : ''}${home ? ' catalog-workspace--home' : ''}${component ? ' catalog-workspace--component' : ''}`}
          dir={rtl ? 'rtl' : 'ltr'}
          tabIndex={-1}
        >
          {page === 'components' && !home && (
            <aside
              id="component-navigation"
              ref={componentSidebar}
              class="catalog-sidebar"
              data-open={mobileOpen}
            >
              <div class="catalog-navigation-tools">
                <SearchInput
                  aria-label="Find a component"
                  placeholder="Find a component…"
                  value={query}
                  onInput={(event) => {
                    setQuery(event.currentTarget.value);
                    setCollapsedSearchGroups({});
                  }}
                />
                <DialogCloseButton
                  class="catalog-navigation-close"
                  aria-label="Close navigation"
                  onClick={closeNavigation}
                />
              </div>
              <nav
                aria-label="Component sections"
                onClick={(event) => {
                  if (
                    event.defaultPrevented ||
                    event.button !== 0 ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  const link =
                    event.target instanceof Element
                      ? event.target.closest('a')
                      : null;
                  if (!link || link.target || link.hasAttribute('download'))
                    return;
                  const destination = new URL(link.href, location.href);
                  const componentPath = new URL(
                    siteHref('components/'),
                    location.origin,
                  ).pathname;
                  if (
                    destination.origin !== location.origin ||
                    !destination.pathname.startsWith(componentPath)
                  )
                    return;
                  event.preventDefault();
                  const selectedName = link.dataset.component ?? null;
                  const opensPlayground =
                    !!selectedName && !!controlPageForName(selectedName);
                  const state = {
                    ...history.state,
                    galleryComponent: selectedName,
                    galleryPlayground: opensPlayground
                      ? destination.hash
                      : null,
                  };
                  if (destination.href !== location.href)
                    history.pushState(state, '', destination.href);
                  else history.replaceState(state, '', destination.href);
                  setActive(currentRoute());
                  setAnchor(location.hash);
                  setActiveControl(selectedName);
                  setMobileOpen(false);
                  if (!destination.hash || opensPlayground) {
                    window.scrollTo(0, 0);
                  }
                }}
              >
                <a
                  class="catalog-directory-link"
                  href={siteHref('components/')}
                  aria-current={active === 'components' ? 'page' : undefined}
                >
                  <CatalogNavigationIcon />
                  All components
                </a>
                {groups.map((group) => {
                  const matchesCategory =
                    normalizeSearch(group) === normalizedQuery;
                  const links = visible
                    .filter((family) => family.group === group)
                    .sort((a, b) => a.title.localeCompare(b.title))
                    .flatMap((family) => {
                      const label =
                        family.sidebarLabel ?? familyLabel(family.title);
                      const grouped = controlsByFamily.get(family.title) ?? [];
                      const direct = controlPages.filter(
                        (entry) => entry.family === family.title,
                      );
                      const directLinks = dedicatedNavigationLinks({
                        controls: direct,
                        grouped,
                        active,
                        matches: matchesCategory ? () => true : matchesQuery,
                      });
                      const matchesLabel = (name: string) =>
                        normalizeSearch(name) === normalizeSearch(label);
                      const primary = grouped.find((item) =>
                        family.sidebarLabel
                          ? matchesLabel(item.name)
                          : item.aliases.some(matchesLabel),
                      );
                      const examples = grouped
                        .filter(
                          (item) =>
                            item !== primary &&
                            !ownsDedicatedRoute(family.title, item) &&
                            (matchesCategory ||
                              item.aliases.some(matchesQuery) ||
                              matchesQuery(
                                sidebarControlLabel(family.title, item.name),
                              )),
                        )
                        .sort((a, b) =>
                          family.title === 'Field configurators' &&
                          (a.name === 'FieldGroup' || b.name === 'FieldGroup')
                            ? Number(b.name === 'FieldGroup') -
                              Number(a.name === 'FieldGroup')
                            : a.name.localeCompare(b.name),
                        );
                      const matching = examples.filter((item) =>
                        anchor
                          ? item.href.endsWith(anchor)
                          : item.aliases.includes(activeControl ?? ''),
                      );
                      const selected =
                        matching.find((item) =>
                          item.aliases.includes(activeControl ?? ''),
                        ) ?? matching[0];
                      const sameFamily =
                        !controlPage && component?.title === family.title;
                      const overview = {
                        label: distinctFamilyLabel(label, direct),
                        family: family.title,
                        href: familyHref(family.title),
                        aliases: primary?.aliases,
                        component: undefined,
                        current:
                          sameFamily &&
                          (anchor
                            ? !selected || primary?.href.endsWith(anchor)
                            : !activeControl),
                      };
                      const exampleLinks = examples.map((item) => ({
                        label: sidebarControlLabel(
                          family.title,
                          (normalizedQuery &&
                            item.aliases.find(matchesQuery)) ||
                            item.name,
                        ),
                        family: family.title,
                        href: item.href,
                        aliases: item.aliases,
                        component: item.name,
                        current: sameFamily && item === selected,
                      }));
                      const showOverview =
                        hasFamilyOverview(
                          family.title,
                          sectionId(family.title),
                        ) &&
                        (matchesCategory ||
                          (!examples.length && !directLinks.length) ||
                          matchesQuery(label) ||
                          primary?.aliases.some(matchesQuery));
                      return [
                        ...(showOverview ? [overview] : []),
                        ...directLinks,
                        ...exampleLinks,
                      ];
                    });
                  if (!links.length) return null;
                  const choice = groupExpansion[group];
                  const open = normalizedQuery
                    ? !collapsedSearchGroups[group]
                    : !!choice?.open ||
                      (component?.group === group && choice?.route !== active);
                  const entriesId = `catalog-nav-${sectionId(group)}`;
                  return (
                    <div class="catalog-component-group" key={group}>
                      <button
                        type="button"
                        class="catalog-group-toggle"
                        aria-expanded={open}
                        aria-controls={entriesId}
                        onClick={() => {
                          if (normalizedQuery) {
                            setCollapsedSearchGroups((previous) => ({
                              ...previous,
                              [group]: open,
                            }));
                          } else {
                            setGroupExpansion((previous) => ({
                              ...previous,
                              [group]: { open: !open, route: active },
                            }));
                          }
                        }}
                      >
                        <svg
                          class="catalog-group-chevron"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m6 4 4 4-4 4" />
                        </svg>
                        <span class="catalog-group-label">{group}</span>
                        <span class="catalog-group-count" aria-hidden="true">
                          {links.length}
                        </span>
                      </button>
                      <ul
                        class="catalog-group-entries"
                        id={entriesId}
                        hidden={!open}
                      >
                        {open &&
                          links.map((link) => (
                            <li key={link.href}>
                              <a
                                class="catalog-nav-link"
                                href={link.href}
                                data-component={link.component}
                                data-controls={link.aliases?.join('|')}
                                aria-current={
                                  link.current ? 'location' : undefined
                                }
                              >
                                <CatalogNavigationIcon
                                  family={link.family}
                                  control={link.component}
                                />
                                {link.label}
                              </a>
                            </li>
                          ))}
                      </ul>
                    </div>
                  );
                })}
                {visible.length === 0 && (
                  <p class="catalog-nav-empty" role="status">
                    No matching components.
                  </p>
                )}
              </nav>
            </aside>
          )}
          {page === 'frameworks' && (
            <aside class="catalog-sidebar catalog-framework-sidebar">
              <nav aria-label="Documentation navigation">
                {documentationGroups.map(({ title, entries }) => (
                  <div
                    class="catalog-nav-group"
                    role="group"
                    aria-labelledby={`docs-${sectionId(title)}`}
                    key={title}
                  >
                    <p id={`docs-${sectionId(title)}`}>{title}</p>
                    {entries.map(({ id, label, href }) => (
                      <a
                        key={id}
                        href={href}
                        aria-current={active === id ? 'page' : undefined}
                      >
                        {label}
                      </a>
                    ))}
                  </div>
                ))}
              </nav>
            </aside>
          )}
          <div class="catalog-content">
            {page === 'frameworks' && active && knownRoute && (
              <nav class="framework-breadcrumb" aria-label="Breadcrumb">
                <a href={siteHref('frameworks/')}>Docs</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">
                  {documentationPage(active)?.label ?? frameworkName}
                </span>
              </nav>
            )}
            {page === 'api' ? (
              children
            ) : home ? (
              <GalleryHome theme={theme} motion={motion} />
            ) : (
              <div
                class={component ? 'component-document-layout' : undefined}
                data-inline-contents={
                  playground ||
                  controlPage?.playgrounds ||
                  component?.title === 'Dashboard'
                    ? ''
                    : undefined
                }
              >
                {component && (
                  <ComponentIntro
                    family={component}
                    controlPage={controlPage}
                  />
                )}
                {component && playground && (
                  <ComponentPlayground key={playground.id} page={playground} />
                )}
                {component && (
                  <ComponentContents
                    family={component.title}
                    route={active}
                    content={content}
                    labelsVersion={apiComponents.length}
                  />
                )}
                <div class="component-document-main" ref={content}>
                  <exampleLabels.Provider value={labels}>
                    <Route.Provider
                      value={component ? sectionId(component.title) : active}
                    >
                      <ActiveControlPage.Provider value={controlPage}>
                        {active === 'components' && included.length > 0 && (
                          <div class="component-intro">
                            <h1>UI components</h1>
                            <p>
                              Browse live examples, source code and API
                              references by component family.
                            </p>
                          </div>
                        )}
                        {/* Explicit section queries retain focused specimen links. */}
                        {active === 'components' && !included.length ? (
                          <ComponentDirectory />
                        ) : knownRoute ? (
                          scopedChildren
                        ) : (
                          <div class="component-intro">
                            <h1>Component not found</h1>
                            <p>Choose a component from the navigation.</p>
                            <a href={componentHref('button')}>
                              Browse components
                            </a>
                          </div>
                        )}
                      </ActiveControlPage.Provider>
                    </Route.Provider>
                  </exampleLabels.Provider>
                  {controlPage && <RelatedControls page={controlPage} />}
                </div>
              </div>
            )}
            <footer class="catalog-footer">
              <span>Revo UI</span>
              <p>
                A shared foundation for{' '}
                <a href="https://rv-grid.com/">RevoGrid</a>,{' '}
                <a href="https://pro.rv-grid.com/">Grid Pro</a>,{' '}
                <a href="https://rv-grid.com/pivot/">Pivot</a>,{' '}
                <a href="https://rv-grid.com/charts/">Charts</a>,{' '}
                <a href="https://rv-grid.com/gantt/">Gantt</a>,{' '}
                <a href="https://rv-grid.com/jsscheduler/">Scheduler</a> and{' '}
                <a href="https://rv-grid.com/kanban/">Kanban</a>.
              </p>
              <a href={componentHref('button')}>Explore components</a>
            </footer>
          </div>
        </main>
      </div>
    </PublishedVersionProvider>
  );
}
