import { createApp, createSSRApp, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it } from 'vitest';
import { VueBadge, VueBadgeButton } from './vue-badge';

it('renders slots and accessible attributes on the server', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(
          VueBadge,
          {
            variant: 'neutral',
            shape: 'rounded',
            'aria-label': 'No demos',
            class: 'counter',
          },
          () => '0',
        ),
    }),
  );
  expect(html).toContain('rv-badge--neutral');
  expect(html).toContain('rv-badge--rounded');
  expect(html).toContain('counter');
  expect(html).toContain('aria-label="No demos"');
  expect(html).toContain('>0</span>');
});

it('updates the selected variant without losing its count', async () => {
  const active = ref(false);
  const app = createApp({
    render: () =>
      h(VueBadge, { variant: active.value ? 'accent' : 'neutral' }, () => '70'),
  });
  const host = document.createElement('div');
  app.mount(host);
  try {
    expect(host.querySelector('.rv-badge--neutral')?.textContent).toBe('70');
    active.value = true;
    await nextTick();
    expect(host.querySelector('.rv-badge--accent')?.textContent).toBe('70');
    expect(host.querySelector('.rv-badge--neutral')).toBeNull();
  } finally {
    app.unmount();
  }
});

it('renders a native button with a label and a zero count on the server', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(
          VueBadgeButton,
          { count: 0, 'aria-pressed': false, class: 'filter' },
          () => 'Tasks',
        ),
    }),
  );
  expect(html).toMatch(/<button[^>]*type="button"/);
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('filter');
  expect(html).toMatch(
    />Tasks<\/span><span[^>]*rv-badge--inline[^>]*>0<\/span><\/button>/,
  );
});

it('forwards button clicks and updates the count and selected variant', async () => {
  const pressed = ref(false);
  const app = createApp({
    render: () =>
      h(
        VueBadgeButton,
        {
          count: pressed.value ? '1,200' : 0,
          badgeVariant: pressed.value ? 'accent' : 'neutral',
          'aria-pressed': pressed.value,
          onClick: () => (pressed.value = true),
        },
        () => 'Tasks',
      ),
  });
  const host = document.createElement('div');
  app.mount(host);
  try {
    const button = host.querySelector('button')!;
    button.click();
    await nextTick();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.querySelector('.rv-badge--accent')?.textContent).toBe(
      '1,200',
    );
  } finally {
    app.unmount();
  }
});
