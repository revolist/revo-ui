# Shared editor lists

`EditorList` handles single-selection keyboard navigation with arrows, Home
and End, skipping disabled rows. `EditorListItem` handles option semantics,
selection, tab stops and presentation. Supply the selected value and click handler.

`EditorListItemContent` supplies reusable icon, primary label and optional secondary description layout. Icons are decorative; callers may supply accessible names on the option. `classNames` preserves product-specific styling hooks. `EditorListGroup` supplies an accessible labeled group and visible heading while keeping navigation under the enclosing list.

Format Cells and the advanced format list use these components. Pro owns the
format definitions, grouping, examples, translations and evaluation.
See [Formatting controls](https://ui.rv-grid.com/components/formatting-controls/).
