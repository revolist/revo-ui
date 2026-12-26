# A controlled notification switch

Each example starts enabled. Toggle once, rerender an unrelated sibling, then reset from the host. The displayed state must always agree with the host. The shared Switch requires a label and receives a boolean in onChange. Reading event.target.checked here loses the value.

These fragments assume the named exports exist in your installation. Check Angular and Svelte in particular before using named adapters. For an older release follow its documented host API or plan a separate upgrade.

## React and Next.js

```tsx
'use client';

import { useState } from 'react';
import { Switch } from '@revolist/ui/react';

export function Notifications() {
  const [enabled, setEnabled] = useState(true);
  return (
    <Switch label="Notifications" checked={enabled} onChange={setEnabled} />
  );
}
```

In Next.js keep the client boundary around the stateful control. Send serializable initial data from the server. In Preact use this same JSX in a Preact project with useState from `preact/hooks`, Switch from `@revolist/ui/preact` and explicit CSS. Omit the client directive there.

## Vue and Nuxt

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Switch } from '@revolist/ui/vue';

const enabled = ref(true);
</script>

<template>
  <Switch v-model="enabled" label="Notifications" />
</template>
```

Use v-model only where the adapter declares a model. It forwards the first callback argument. A separate change handler can also run. Avoid persisting twice. Use scoped slots for framework content.

## Angular

```ts
import { Component } from '@angular/core';
import { Switch } from '@revolist/ui/angular';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [Switch],
  template: `
    <rv-switch
      label="Notifications"
      [checked]="enabled"
      (checkedChange)="enabled = $event"
    />
  `,
})
export class NotificationsComponent {
  enabled = true;
}
```

Read the generated selector and output names. Outputs carry the first argument. For a callback that must return a value, check the typed callback input. Use rvUiSlot templates for supported projected content.

## Svelte 5

```svelte
<script lang="ts">
  import { Switch } from '@revolist/ui/svelte';

  let enabled = $state(true);
</script>

<Switch label="Notifications" bind:checked={enabled} />
```

Inspect the component's bindable prop before using bind. For other events use declared callbacks, and use snippets for supported content.

## Vanilla TypeScript

```ts
import { createFrameworkMount, uiComponents } from '@revolist/ui/framework';

export function mountNotifications(
  host: HTMLElement,
  initial: boolean,
  save: (next: boolean) => void,
) {
  const mount = createFrameworkMount(host, () => {});
  let disposed = false;

  function update(checked: boolean) {
    if (disposed) return;
    mount.render(uiComponents.Switch, {
      label: 'Notifications',
      checked,
      onChange(next: boolean) {
        if (disposed) return;
        update(next);
        save(next);
      },
    });
  }

  update(initial);
  return {
    update,
    destroy() {
      if (disposed) return;
      disposed = true;
      mount.destroy();
    },
  };
}
```

Keep one mount per host. Pass the saved value and a persistence callback. Call `update(false)` for a silent parent reset or roll back a failed save with the last confirmed value. Call `destroy()` before removing the view. For extracted styles pass `{ styles: false }` as the third argument to createFrameworkMount and load the CSS in the host root. This text-only control needs no framework content targets. If rendering host-framework content, use the matching adapter to manage its targets.

## Beyond a switch

A SegmentedSwitch defaults to tablist. For a single period filter, choose role="radiogroup", an ariaLabel and stable option values. Use onChange for the selected value. For tabs, associate each option with its panel. Test arrows, Home, End and a disabled option. Never defer persistence to onSelectionAnimationEnd. Interrupted or reduced motion can skip it.

## Worked example — period filter with incomplete data

This Vue report has a zero result, an unavailable result and a disabled future period. The current model selects both the visible label and amount. A click and a keyboard change follow the same path.

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { SegmentedSwitch } from '@revolist/ui/vue';

const periods = [
  { value: 'q1', label: 'Q1', cents: 0 },
  { value: 'q2', label: 'Q2', cents: null },
  { value: 'q3', label: 'Q3', cents: 123450 },
  { value: 'q4', label: 'Q4', cents: null, disabled: true },
];
const selected = ref<string | number>('q1');
const current = computed(() => periods.find((p) => p.value === selected.value));
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
const amount = computed(() => {
  const cents = current.value?.cents;
  return cents == null ? 'Unavailable' : currency.format(cents / 100);
});
</script>

<template>
  <SegmentedSwitch
    v-model="selected"
    role="radiogroup"
    ariaLabel="Reporting quarter"
    :options="periods"
  />
  <p aria-live="polite">{{ current?.label }} revenue · {{ amount }}</p>
</template>
```

Check Q1 ($0.00), Q2 (Unavailable) and End (Q3, $1,234.50). Q4 stays disabled. On a server-backed screen, observe only the selected model for query changes, cancel the previous request and discard late results. Keep the last confirmed period attached to its own amount during loading.
