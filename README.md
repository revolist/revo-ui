<a href="https://ui.rv-grid.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg" />
    <img src="public/logo.svg" alt="Revo UI" width="320" />
  </picture>
</a>

# Open-source components for data-rich applications

[![npm version](https://img.shields.io/npm/v/%40revolist%2Fui?style=flat&color=2563eb)](https://www.npmjs.com/package/@revolist/ui)
[![MIT license](https://img.shields.io/github/license/revolist/revo-ui?style=flat&color=16a34a)](LICENSE)
[![Build status](https://img.shields.io/github/actions/workflow/status/revolist/revo-ui/pages.yml?branch=main&style=flat&label=build)](https://github.com/revolist/revo-ui/actions/workflows/pages.yml)
[![0 runtime dependencies](https://img.shields.io/badge/dependencies-0-16a34a?style=flat)](https://www.npmjs.com/package/@revolist/ui?activeTab=dependencies)
[![Tree-shakeable ESM](https://img.shields.io/badge/tree%20shaking-supported-16a34a?style=flat)](docs/bundle-size.md)
[![Component + styles: 15.4 KiB gzip](https://img.shields.io/badge/Component%20%2B%20styles-15.4%20KiB%20gzip-16a34a?style=flat)](docs/bundle-size.md)

Revo UI (`@revolist/ui`) provides a [widget grid](#build-a-reporting-dashboard), charts,
editable timelines, date and time pickers, dropdowns, AI chat, a PDF viewer and
form controls for data-rich applications.
Use React, Vue, Angular, Svelte, Preact or vanilla TypeScript. Customize the
components with theme tokens, presets and CSS parts.

[Live components](https://ui.rv-grid.com/components/buttons/) · [Interactive overview](https://ui.rv-grid.com/) · [Framework guides](https://ui.rv-grid.com/frameworks/) · [RevoGrid](https://rv-grid.com/) · [Pro documentation](https://pro.rv-grid.com/)

[![Weekly planner demo showing member selection, time-grid editing, and a live daily-hours chart](docs/assets/components-demo.gif)](https://ui.rv-grid.com/)

[View a static preview](docs/assets/planner-preview.png)

## Get started

```sh
pnpm add @revolist/ui
```

For a quick start in vanilla TypeScript, add `<div id="app"></div>` to your page and render a button:

```ts
import { createFrameworkMount, uiComponents } from '@revolist/ui/framework';

const mount = createFrameworkMount(
  document.querySelector<HTMLElement>('#app')!,
  () => {},
);
mount.render(uiComponents.Button, {
  children: 'Create report',
  onClick: () => alert('Report created'),
});
// Call mount.destroy() when removing the view.
```

## Build a reporting dashboard

With `WidgetGrid`, teams can arrange the same reports around different workflows.
Finance can give a budget variance chart more space while operations keeps an
orders table next to regional targets. Users can move and resize widgets by
dragging or using the arrow keys, lock key reports in place and fill gaps automatically.

[![Moving Orders beside Total revenue and narrowing the budget chart as the channel chart automatically expands](docs/assets/widget-grid.gif)](https://ui.rv-grid.com/components/dashboard/)

[Try the grid](https://ui.rv-grid.com/components/dashboard/) · [View a static preview](docs/assets/widget-grid-preview.png) · [Explore the layout API](https://ui.rv-grid.com/api/dashboard/)

Each widget is your own component. Start with an ordered list and let the grid
place the cards, or specify positions and sizes. Configure a separate layout for
smaller screens or stack cards in reading order. Your application decides which
reports each user can access and where to save their layout.

Use [`WidgetGrid` in Preact](src/dashboard/widget-grid-usage.tsx) or use
[`createWidgetGrid` with framework slots](examples/widget-grid/) in React, Vue,
Angular or Svelte. Both APIs support optional positions and dimensions.
Use `attachDashboardLayout` for existing, fully positioned DOM elements.

For widget configuration, replacement, shared filters and versioned saves, see the [dashboard builder guide](docs/dashboard-builder.md).

## Coding agents

Follow the [AI Skills guide](https://ui.rv-grid.com/frameworks/ai-skills/) to install the skills, verify activation and try a review. Run this in your application directory.

```sh
npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review
```

Ask `revo-ui` to build a controlled component in your framework or
`revo-ui-review` to check keyboard access, theming and state changes.

## Customize components

Use JSON presets and CSS to set colors, radii, component options and motion.
Your application owns state and event handlers. Preview and export presets in
the [customization workspace](https://ui.rv-grid.com/customize/), or follow the
[themes and presets guide](docs/presets.md).

React, Vue, Angular and Svelte adapters automatically load their component styles. For extracted CSS, use the matching `/unstyled` entry and import shared styles once:

```ts
import '@revolist/ui/styles.css';
```

For smaller extracted stylesheets, use `styles/base.css` and only the required families. Direct Preact/native rendering also uses explicit CSS. See [automatic/extracted styles, CSP configuration and bundle-size budgets](docs/bundle-size.md).

For server-rendered applications, see the [SSR and hydration guide](docs/ssr.md) for framework recipes, initial CSS delivery, fallbacks and CSP.

For browser use without a build step, see the [JavaScript / CDN guide](https://ui.rv-grid.com/frameworks/javascript-cdn/).

## Framework support

The adapters share the same component implementations. For named Angular and
Svelte exports in the source build, see the [Angular](docs/ssr-angular.md) and
[SvelteKit](docs/ssr-sveltekit.md) guides. Check the installed version for
availability.

Guides: [React](https://ui.rv-grid.com/frameworks/react/) · [Vue](https://ui.rv-grid.com/frameworks/vue/) · [Angular](https://ui.rv-grid.com/frameworks/angular/) · [Svelte](https://ui.rv-grid.com/frameworks/svelte/) · [Preact](https://ui.rv-grid.com/frameworks/preact/) · [Vanilla TypeScript](https://ui.rv-grid.com/frameworks/vanilla-typescript/).

| Framework                                                                                         | Integration                                                                                                     |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| <img src="src/assets/frameworks/react.svg" width="24" height="24" alt=""> React                   | Named components from `@revolist/ui/react`, with React state, children, and callbacks.                          |
| <img src="src/assets/frameworks/vue.svg" width="24" height="24" alt=""> Vue                       | Named components from `@revolist/ui/vue`, with events, slots, and `v-model` for controls with a declared model. |
| <img src="src/assets/frameworks/angular.svg" width="24" height="24" alt=""> Angular               | Named standalone components from `@revolist/ui/angular`, with typed inputs, events and `rvUiSlot` templates.    |
| <img src="src/assets/frameworks/svelte.svg" width="24" height="24" alt=""> Svelte                 | Named Svelte 5 components from `@revolist/ui/svelte`, with typed props, model bindings, callbacks and snippets. |
| <img src="src/assets/frameworks/preact.svg" width="24" height="24" alt=""> Preact                 | Components from `@revolist/ui/preact`, with Preact hooks and JSX.                                               |
| <img src="src/assets/frameworks/typescript.svg" width="24" height="24" alt=""> Vanilla TypeScript | Mount components into a DOM element with `createFrameworkMount` from `@revolist/ui/framework`.                  |

For a narrow dependency graph, import the matching component entry, for example `@revolist/ui/angular/svg-button` or `@revolist/ui/svelte/svg-button`. Each exports `SvgButton`; `/unstyled` variants use application-managed CSS.

For a Vue button with an inline count, import `VueBadgeButton` from
`@revolist/ui/vue-badge` and load `@revolist/ui/styles/base.scss`.
Use the default slot for the label and pass native button attributes and
listeners directly to the component.

```vue
<VueBadgeButton :count="12" @click="showTasks">Tasks</VueBadgeButton>
```

Use [DateInput](docs/api/DateInput.md) for segmented date entry with arrow keys. For calendar and time selection, use the shared picker controls. See the [native input migration guide](docs/temporal-input-migration.md) when replacing `DateInput`, `TimeInput`, or `DateTimeInput`.

## Components

- [Buttons](https://ui.rv-grid.com/components/buttons/) — Actions, icon buttons, toggles, and button groups.
- [Inputs and forms](https://ui.rv-grid.com/components/inputs-and-forms/) — Text, search, numbers, validation, and field layouts.
- [Multi/selects, autocomplete](https://ui.rv-grid.com/components/multi-selects-autocomplete/) — Single/multi-select, input autocomplete, optional tags and remote lookup.
- [Resource selection](https://ui.rv-grid.com/components/resource-selection/) — People and resource pickers, user images and avatars.
- [Selection controls](https://ui.rv-grid.com/components/selection-controls/) — Checkboxes, switches, radio buttons, and choice chips.
- [Tabs and lists](https://ui.rv-grid.com/components/tabs-and-lists/) — Tabs, segmented controls, and selectable lists.
- [Sliders](https://ui.rv-grid.com/components/sliders/) — Single values and ranges with labels and value badges.
- [Timeline](https://ui.rv-grid.com/components/timeline-track/) — Draggable, resizable events with colors and tooltips.
- [Calendars and dates](https://ui.rv-grid.com/components/calendar-and-dates/) — Calendars, date selection, ranges, and weekly planning.
- [Time pickers](https://ui.rv-grid.com/components/time-pickers/) — Time-only fields, business hours, seconds, and clock formats.
- [Date and time fields](https://ui.rv-grid.com/components/date-and-time-fields/) — DateTimeField inputs and configurable date/time editors.
- [Charts](https://ui.rv-grid.com/components/charts-and-range-selection/) — Bar, line, and area charts with tooltips and range selection.
- [Tooltip API and behavior](docs/tooltip.md) — Placement, timing groups, controlled state, rich/async content, delegation, events, and imperative methods.
- [Dialogs and tooltips](https://ui.rv-grid.com/components/dialogs-and-floating-surfaces/) — Dialogs, confirmations, popovers, and tooltips.
- [Menus and toolbars](https://ui.rv-grid.com/components/menus-and-toolbars/) — Dropdown menus, nested commands, and toolbar actions.
- [Status and feedback](https://ui.rv-grid.com/components/status-and-feedback/) — Badges, alerts, loading indicators, and empty states.
- [Widget grid](#build-a-reporting-dashboard) — Responsive dashboards with draggable, resizable widgets and automatic placement.
- [Layout](https://ui.rv-grid.com/components/layout/) — Panels, resizable split views, and expandable sections.
- [Pagination](https://ui.rv-grid.com/components/pagination/) — Page navigation for tables and lists.
- [Progress and rating](https://ui.rv-grid.com/components/progress-and-rating/) — Progress bars, circular indicators, and star ratings.
- [Activity messages](https://ui.rv-grid.com/components/activity-messages/) — Updates with avatars, timestamps, and actions.
- [AI assistant](https://ui.rv-grid.com/components/ai-assistant/) — Chat messages, prompts, suggestions, and task states.
- [PDF viewer](https://ui.rv-grid.com/components/pdf-viewer/) — PDF navigation, search, zoom, and download controls.
- [Color](https://ui.rv-grid.com/components/color/) — Choose a color from a palette or picker and apply shared semantic interface colors.
- [Field configurators](https://ui.rv-grid.com/components/field-configurators/) — Compose field libraries, selected-field lists, ordering, summaries, actions and drop feedback from shared pieces.
- [Formatting controls](https://ui.rv-grid.com/components/formatting-controls/) — Typography choices, icon choices, inspector sections, preview comparisons and contextual filter badges.

## Complete component reference

For individual component props and API details, see the [complete component reference](docs/component-reference.md#complete-component-reference).

## RevoGrid products

Build alongside [RevoGrid](https://rv-grid.com/), [Grid Pro](https://pro.rv-grid.com/), [Charts](https://rv-grid.com/charts/), [Pivot](https://rv-grid.com/pivot/), [Gantt](https://rv-grid.com/gantt/), [Scheduler](https://rv-grid.com/jsscheduler/), and [Kanban](https://rv-grid.com/kanban/).

## Licensing

Revo UI is [MIT licensed](LICENSE). Anyone can use, modify, and distribute it, including in commercial projects.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, tests and pull requests.
Follow the [Code of Conduct](CODE_OF_CONDUCT.md) and report vulnerabilities
privately using [SECURITY.md](SECURITY.md).

## Develop from source

The library and gallery are in this repository. No private repository access is
needed.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm --filter @revolist/ui lint
pnpm --filter @revolist/ui test
pnpm build
pnpm --filter @revolist/ui pack:public
pnpm --filter @revolist/ui test:public
pnpm build:demo
```

Framework-independent date helpers are available from `@revolist/ui/dates`:

```ts
import {
  addDays,
  diffInCalendarDays,
  formatCalendarDateDisplay,
  isValidIsoDate,
  startOfMonth,
} from '@revolist/ui/dates';

const to = '2026-11-16';
if (isValidIsoDate(to)) {
  const from = addDays(to, -6);
  const inclusiveDays = diffInCalendarDays(from, to) + 1; // 7
  const monthStart = startOfMonth(to); // 2026-11-01
  const label = formatCalendarDateDisplay(from, 'en-GB'); // 10 Nov 2026
}
```

Validate untrusted strings with `isValidIsoDate` before date arithmetic. It accepts
strict `YYYY-MM-DD` calendar dates and rejects impossible dates and timestamps.
`addDays` uses UTC arithmetic and preserves date-only versus datetime output;
`diffInCalendarDays` returns the signed day difference, so inclusive ranges add one.
`formatCalendarDateDisplay` accepts a locale and optional timezone; date-only
strings retain their civil date regardless of timezone. It returns `undefined`
for invalid values. The entry point also exports ISO types, parsing and
serialization helpers, `subtractDays`, `endOfMonth`, and `compareIsoDates`.
These utilities do not require a framework, DOM, or stylesheet.

[Compose Revo UI behaviors](docs/behaviors.md) for custom DOM controls, keyboard and accessibility checks, or host-defined agent actions.

Library source is in `package/`; the root manifest defines public exports.
`internal/` contains date and chart utilities bundled into the distribution.
The gallery lives in `src/`. Both builds use `vite.config.ts`; library builds
select `--mode library`. The npm archive includes this README.

Package maintainers: [UI publication and synchronized Pro releases](docs/releases.md).
