# Compose and test Revo UI behaviors

Use `@revolist/ui/behaviors` to attach Revo UI interactions to DOM elements
that your application renders. Use the complete Revo UI controls when they
already provide the interaction and markup you need.

## Keyboard and focus

This example adds one tab stop plus arrow, Home and End navigation to a
horizontal toolbar. The buttons retain their native activation behavior.

```html
<div id="formatting" role="toolbar" aria-label="Text formatting">
  <button type="button">Bold</button>
  <button type="button" disabled>Underline</button>
  <button type="button">Italic</button>
</div>
```

```ts
import { attachRovingFocus } from '@revolist/ui/behaviors';

const toolbar = document.querySelector<HTMLElement>('#formatting')!;
const navigation = attachRovingFocus(toolbar, {
  orientation: 'horizontal',
  items: () => [...toolbar.querySelectorAll<HTMLButtonElement>('button')],
});
```

Call `navigation.refresh()` after the item list or its disabled state
changes. Call `navigation.destroy()` when unmounting to remove listeners and
restore original tab indices. Set `manageTabIndex: false` if your renderer
already sets the tab stops.

Use `createFocusRecovery(document, reveal)` for a logical target whose DOM
element can mount after a render. Bind each mounted element to its key, call
the disposer returned by `bind` on unmount, and call `destroy()` when the
whole control unmounts. If the framework binds an element before it connects
or while it is disabled, use `refresh()` in the commit that makes the element
available. Pass the owning `ShadowRoot` instead of `document` for a control in
a closed shadow tree. A newer request, a focus move, or a pointer press
cancels a pending request.

## Popups, selection and resizing

- Use `PopoverController` to position and dismiss an anchored popup.
  `onBeforeDismiss(details)` can veto Escape, outside presses, or an opted-in
  press on the anchor. Its details include `reason`, `source`, the DOM event
  and `restoreFocus`. Call `destroy()` when unmounting.
- Use `optionIndexForKey` and `createTypeahead` to find an active item for an
  option list. Use `nextSelection` to calculate the next controlled value.
  Supply `equals` if your renderer recreates options.
- Use `attachResizeHandle` for a keyboard- and pointer-operated separator.
  `onChange(value)` retains its existing signature. Optional
  `onResize(value, details)` reports the interaction source and event. Use
  `startDragSession` when you own the drag's geometry and need to track a
  single pointer with release, cancellation and blur cleanup. Escape on the
  focused drag handle ends its session before that key can dismiss a containing
  popup.

The shared dismissal order applies to Revo UI dialogs, popovers, editor
popups and dropdowns. Integrate custom overlays using `PopoverController`
when they need the same Escape ownership. Applications own rendering,
validation and persistence.

## Test your composition

Use `@revolist/ui/testing` with a mounted fixture and your test runner.
`checkPattern` returns a list of DOM contract failures. For example, when a
combobox is open:

```ts
import { checkPattern } from '@revolist/ui/testing';

const field = document.querySelector<HTMLElement>('[role="combobox"]')!;
const failures = checkPattern(field, 'combobox');
if (failures.length) throw new Error(failures.join('\n'));
```

Use `checkKeyboardNavigation` or `checkDirection` with a browser test
driver's key-press callback. Use `checkFocusRecovery` for a single dismissal or
`checkPopupOwnership` for an innermost-first sequence with one Escape per
layer. Make the callback wait for the UI update if the host renders
asynchronously. The combobox check verifies the popup's declared role and
the ownership of its active descendant. The slider check accepts the native
range input's implicit role. Use browser accessibility scans and
assistive-technology testing for wider coverage.

## Register actions for an agent

Use `@revolist/ui/agent` to give an agent access to the same validated
commands the host application already uses. Register stable control and action
IDs. Each control defines the state to expose, and each action defines its
input validator and command. Supply a host approval callback for actions marked
`requiresApproval`.

```ts
import { createRevoAgent, defineAgentAction } from '@revolist/ui/agent';

let status: 'open' | 'closed' = 'open';
const setStatus = (value: typeof status) => {
  status = value;
};

const agent = createRevoAgent();
const unregister = agent.register('orders-filter', {
  label: 'Order status',
  snapshot: () => ({ status }),
  actions: {
    setStatus: defineAgentAction(
      { description: 'Filter orders by status' },
      (value) => {
        if (value !== 'open' && value !== 'closed')
          throw new TypeError('Invalid status');
        return value;
      },
      setStatus,
    ),
  },
});

await agent.execute({
  control: 'orders-filter',
  action: 'setStatus',
  input: 'closed',
});
unregister();
```

In an application, call the same `setStatus` command from the UI callback and
agent handler. Read `agent.snapshot()` to discover registered actions and
state. Inputs, snapshots, action schemas and command results use JSON-compatible
data (plain records, dense arrays, finite numbers, strings, booleans and null).
Snapshots, approval metadata and results are detached copies: changing them
does not run a host command. Convert dates, maps and other application objects
to this data contract before returning them. A command may have committed even
when its result is invalid; a rejected result is not a rollback signal.

Use the action's abort signal in asynchronous commands. When the caller aborts
or the control unregisters, the signal aborts. An asynchronous action that
resolves after that point rejects with the signal's reason. Pass the signal to
pending work and check it again before committing to host state. The host owns
permissions and business validation at commit time.

The native select example shares a status command between the control's
change listener and approved agent actions. It validates inputs, checks for
cancellation before applying a change and disposes both registrations.
[View the native select example](https://github.com/revolist/revo-ui/blob/main/examples/agent/order-status.ts).

Run the example checks with `pnpm exec vitest run package/agent/order-status-example.test.ts`.

## Component composition

Use a framework's existing slots or render callbacks with these behavior
functions. A separate component definition or slot system would need to
preserve framework-owned refs, portals, controlled events and server entry
points. The current composition starts with the existing menu, dropdown and
resize implementations as reference consumers.
