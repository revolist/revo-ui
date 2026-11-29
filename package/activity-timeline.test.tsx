import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it } from 'vitest';
import { ActivityTimeline } from './activity-timeline';
it('renders a leading date once when a vertical timeline is updated', () => {
  const host = document.createElement('div');
  const entries = [
    { id: 'a', avatar: 'A', timestamp: 'January', content: 'Launch' },
  ];
  act(() =>
    render(
      <ActivityTimeline label="Roadmap" layout="leading" entries={entries} />,
      host,
    ),
  );
  expect(host.querySelector('[data-part="leading-time"]')?.textContent).toBe(
    'January',
  );
  expect(host.textContent?.match(/January/g)).toHaveLength(1);
  act(() =>
    render(
      <ActivityTimeline
        label="Roadmap"
        layout="leading"
        orientation="horizontal"
        entries={entries}
      />,
      host,
    ),
  );
  expect(host.querySelector('[data-part="leading-time"]')?.textContent).toBe(
    'January',
  );
  expect(host.textContent?.match(/January/g)).toHaveLength(1);
  act(() => render(null, host));
});
it('exposes direction, layout and current milestone without making the list interactive', () => {
  const host = document.createElement('div');
  act(() =>
    render(
      <ActivityTimeline
        label="Roadmap"
        orientation="horizontal"
        layout="leading"
        entries={[
          {
            id: 'done',
            avatar: '✓',
            timestamp: 'Jan',
            content: 'Done',
            state: 'complete',
          },
          {
            id: 'now',
            avatar: '●',
            timestamp: 'Feb',
            content: 'Now',
            state: 'current',
          },
        ]}
      />,
      host,
    ),
  );
  const timeline = host.querySelector('ol')!;
  expect(timeline.dataset.orientation).toBe('horizontal');
  expect(timeline.dataset.layout).toBe('leading');
  expect(timeline.querySelectorAll('li')[1].getAttribute('aria-current')).toBe(
    'step',
  );
  expect(timeline.querySelector('button')).toBeNull();
  act(() => render(null, host));
});
it('renders chronological entries with shared activity content and actions', () => {
  const host = document.createElement('div');
  act(() =>
    render(
      <ActivityTimeline
        label="Activity"
        entries={[
          {
            id: '1',
            avatar: 'A',
            timestamp: 'Today',
            header: 'Alex',
            content: 'Updated',
            actions: <button>Open</button>,
          },
        ]}
      />,
      host,
    ),
  );
  expect(host.querySelector('ol')?.getAttribute('aria-label')).toBe('Activity');
  expect(host.querySelectorAll('li')).toHaveLength(1);
  expect(host.querySelector('.rv-activity-message')?.textContent).toContain(
    'Updated',
  );
  expect(host.querySelector('button')?.textContent).toBe('Open');
  act(() => render(null, host));
});
