# Shared dialogs

Use `DialogController` or `createDialogElements` for native DOM dialogs. Pro's
`DialogPlugin` adds grid theme, popup and focus coordination; Scheduler uses it.

Preact editors compose `DialogForm`, `DialogHeader`, `DialogBody`, `DialogFooter`, `DialogActions`, `DialogCloseButton` and `DialogTitleInput` from `@revolist/ui/dialog/dialog.parts`. Header and title refs refer to native elements. Existing `DialogHeader`, `DialogBody` and `DialogFooter` exports from `pickers` remain aliases to this owner.

Import shared UI styles once. Parts add the same `rv-dialog__*` classes as native DOM dialogs. Product classes and native attributes/events pass through. The close control always uses `type="button"`; submit buttons remain explicit in the consumer. Editable titles are transparent, inherit dialog colors and expose the focus accent on the header. Titles still require a visible or screen-reader label supplied by the editor.

Kanban card, Gantt task and Scheduler event editors share these parts. They retain native `<dialog>` roots, opening/closing, drag hooks, accessible names and form policy. Custom Gantt editor renderers retain their existing lifecycle. Resource/color/date controls already use shared UI primitives with product adapters; parsing, validation, readonly state and data commits stay in their products.

Products own widths, field layout, schema labels, icons and theme aliases.
Customize the panel with `--rv-dialog-*` and the editable title with
`--rv-dialog-title-size` and `--rv-dialog-title-accent`.
