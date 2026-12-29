# RecordNavigation

Move through an ordered set of records.

[Live example](https://ui.rv-grid.com/components/record-navigation/) · [Component index](../component-reference.md)

```ts
import { createRecordNavigation } from '@revolist/ui/native';
```

## Options

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `index` | `number` | Yes | Zero-based current position. The previous button is disabled at the first record. |
| `count` | `number` | Yes | Number of available records. The next button is disabled at the last record. |
| `label` | `string` | Yes | Visible position text and accessible group name. |
| `previousLabel` | `string` | Yes | Accessible name for the previous button. |
| `nextLabel` | `string` | Yes | Accessible name for the next button. |
| `previousText` | `string \| undefined` | No | Visible previous button text. Falls back to a chevron. |
| `nextText` | `string \| undefined` | No | Visible next button text. Falls back to a chevron. |
| `className` | `string \| undefined` | No | Additional CSS classes for the navigation group. |

## Callbacks

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `onPrevious` | `() => void` | Yes | Requests the preceding record. The host updates the current index. |
| `onNext` | `() => void` | Yes | Requests the following record. The host updates the current index. |

## Functions

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `createRecordNavigation` | `(doc: Document, options: RecordNavigationOptions) => HTMLElement` | Yes | Create a bounded previous/next control for navigating records. |

## Framework slots

This entry has no framework adapter slots.
