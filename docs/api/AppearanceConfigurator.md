# AppearanceConfigurator

Edit a grid’s density, row and column styling, and column interactions.

[Live example](https://ui.rv-grid.com/components/appearance-configurator/) · [Component index](../component-reference.md)

```ts
import { AppearanceConfigurator } from '@revolist/ui/appearance-configurator';
```

## Props

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `labels` | `AppearanceConfiguratorLabels` | Yes | Localized headings, field labels and reset button text. |
| `densityOptions` | `readonly { value: string; label: string; }[]` | Yes | Density choices with host-defined values and display labels. |
| `state` | `AppearanceConfiguratorState` | Yes | Current appearance state supplied by the host. |

## Callbacks

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(patch: Partial<AppearanceConfiguratorState>) => void` | Yes | Receives a patch containing the setting changed by the user. |
| `onReset` | `() => void` | Yes | Requests that the host restore its defaults. |

## Framework slots

This entry has no framework adapter slots.
