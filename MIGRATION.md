# Current UI APIs

## Colour scheme (breaking)

The shared styles default to light and use explicit Revo UI scopes in place of `prefers-color-scheme`, `.dark` classes, and `data-theme` on ancestors. Native controls with `data-theme="auto"` render light.

Set `data-rv-color-scheme="dark"` on your app root or a container to use dark UI styles, or choose a dark Core theme such as `theme="darkCompact"` on a `revo-grid`. See [Theme and customization](COLORS.md#theme-and-customization).

The self-contained `.rv-native-controls` palette is scoped to the control
host. Set `data-rv-color-scheme="dark"` on that host when it should render
dark inside an app-level dark scope.

This change removes compatibility-only component names, CSS hooks and forwarding modules. Native mounting APIs (`createPreactElement`, `mountColorPicker`, native controls and dialogs) and React, Vue, Angular and Svelte adapters remain supported.

## Component names

Use the current names from the matching framework entry:

| Removed name     | Current name           |
| ---------------- | ---------------------- |
| `Icon`           | `SvgIcon`              |
| `RemovableChip`  | `FilterChip`           |
| `Slider`         | `SingleValueSlider`    |
| `RangeSlider`    | `PreactRangeSlider`    |
| `ResourcePicker` | `SharedResourcePicker` |
| `FeedbackPanel`  | `StatusFeedbackPanel`  |

The same names apply to the Angular/Svelte `UiComponent` component selector. Local import aliases are ordinary language aliases and remain available, for example `import { SingleValueSlider as Slider } from '@revolist/ui/react'`.

Import `Legend` from `@revolist/ui/legend` or the framework entry, rather than `@revolist/ui/filter-controls`. Use `ControlTooltip` instead of the unused `TooltipSurface` export. Render `DialogActionFooter` or `ActionFooterView` directly instead of calling the removed `renderDialogActionFooter(h, props)` signature.

## React native `Select` (breaking)

`@revolist/ui/react-control` no longer exports `Select`, a wrapper around the native `<select>`. Use `Dropdown` from `@revolist/ui/react`, which the other frameworks also have. A plain `<select>` still takes the shared presentation through `applyControlPresentation(root)`.

## Dropdown keyboard and resource picker rows

Tab now closes an open dropdown and moves to the next control. Set `config.nativeTabNavigation: false` to keep Tab inside the popup. Dropdowns with `closeOnTab` or `autoOpen`, such as grid editors, behave as before.

Rows of the resource picker's dropdown are `<li role="option">` elements. The checkbox in a row only shows its state, so select a row by clicking the row. The inline presentation still uses labels with native checkboxes.

## Listbox and Tree focus

Listbox and Tree are one Tab stop. Focus stays on the list or tree, and `aria-activedescendant` names the active row. Options and tree items no longer take focus. `ListboxOption` defaults to `tabindex="-1"`, and code that focused an option, or looked for the one with `tabindex="0"`, should focus the list instead. Screen readers announce the active row the same way, through the list.

Listbox also takes its options as data: pass `options` (`value`, `label`, an optional `description` and `disabled`) and the selected `value` instead of `ListboxOption` children. Children remain supported, for icons and custom content.

## Styling

`TimeGrid` and `BrushRange` no longer accept `legacyClassPrefix`. Use `rv-time-grid__*` and `brush-range__*` respectively. Slider endpoints use the shared `fromSlider` and `toSlider` classes. Product-owned filter headers, summaries and action controls retain their product-owned names.

Checkbox customization uses `--rv-ui-checkbox-bg`, `--rv-ui-checkbox-border`, `--rv-ui-checkbox-checked`, `--rv-ui-checkbox-check` and `--rv-ui-checkbox-focus`; RowSelect/ColumnDialog variable aliases are removed.

The active rating and pagination style rules are now in `styles/rating.css` and `styles/pagination.css`, and remain included by the main stylesheet. Primitive `$legacy-*` Sass aliases are removed; internal styles use the existing palette lookup API. The unused scalar-slider fill element is removed; its current range input owns the fill.

## Date/time labels

A time picker uses `text.chooseTime`, falling back to its default time label. It no longer borrows `text.chooseDate`. Date pickers continue to use `text.chooseDate`.

## Source ownership

Forwarding-only `.ts` modules have been replaced by their owning TSX implementations at the canonical module paths. Public package entry names stay unchanged. The native mounting bridge remains the shared owner of element-returning adapters.
