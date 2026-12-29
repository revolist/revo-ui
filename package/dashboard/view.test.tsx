import { h, render, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { WidgetGrid, type WidgetGridItem } from './view';

const sampleWidgets = [{ title: 'Income' }, { title: 'Orders' }];

function Card({ children }: { children: ComponentChildren }) {
  const [count, setCount] = useState(0);
  return (
    <>
      {children}
      <button type="button" onClick={() => setCount(count + 1)}>
        Count {count}
      </button>
    </>
  );
}

it('keeps caller-rendered widgets and their local state through ID-free layout edits', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onChange = vi.fn();

  function Example() {
    const [layout, setLayout] = useState<typeof sampleWidgets>([]);
    return (
      <>
        <button type="button" onClick={() => setLayout(sampleWidgets)}>
          Add reports
        </button>
        <WidgetGrid
          layout={layout}
          onLayoutChange={(next) => {
            onChange(next);
            setLayout(next);
          }}
        >
          {(widget, { root, move, resize }) => (
            <article {...root} aria-label={widget.title}>
              <Card>
                <header>
                  <button type="button" {...move}>
                    {widget.title}
                  </button>
                </header>
                {widget.title === 'Income' && (
                  <button type="button" {...resize}>
                    Resize
                  </button>
                )}
              </Card>
            </article>
          )}
        </WidgetGrid>
      </>
    );
  }

  try {
    act(() => render(<Example />, host));
    const grid = host.querySelector('.rv-dashboard')!;
    expect(grid.children).toHaveLength(0);
    act(() => host.querySelector('button')!.click());
    const widget = grid.querySelector<HTMLElement>('[aria-label="Income"]')!;
    const move = widget.querySelector('button')!;
    const count = widget.querySelectorAll('button')[2];
    act(() => count.click());
    act(() =>
      move.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
      ),
    );
    expect(grid.lastElementChild).toBe(widget);
    expect(widget.style.gridRow).toBe('3 / span 2');
    expect(count.textContent).toBe('Count 1');
    expect(
      onChange.mock.lastCall?.[0].every(
        (item: WidgetGridItem) => !('id' in item),
      ),
    ).toBe(true);
    expect(
      grid.querySelector('[aria-label="Orders"] [data-rv-resize]'),
    ).toBeNull();
    expect(sampleWidgets[0]).toEqual({ title: 'Income' });
    expect(onChange.mock.lastCall?.[0][0]).toEqual({
      title: 'Orders',
      x: 0,
      y: 0,
    });
  } finally {
    act(() => render(null, host));
    host.remove();
  }
});

it('matches breakpoint layouts by an existing key and preserves caller metadata', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const desktop = {
    key: 'profit',
    id: 12,
    title: 'Profit',
    x: 0,
    y: 0,
    width: 6,
    height: 2,
  };
  const getKey = (widget: typeof desktop) => widget.key;
  const onChange = vi.fn();

  function Example() {
    const [title, setTitle] = useState(desktop.title);
    return (
      <>
        <button type="button" onClick={() => setTitle('Net profit')}>
          Rename
        </button>
        <WidgetGrid
          layout={[{ ...desktop, title }]}
          options={{
            breakpoints: [
              {
                id: 'phone',
                maxWidth: 640,
                mode: 'grid',
                columns: 4,
                widgets: [{ ...desktop, title, width: 4, height: 3 }],
              },
            ],
          }}
          getKey={getKey}
          onLayoutChange={onChange}
        >
          {(widget, { root, resize }) => (
            <article {...root}>
              <Card>
                <button type="button" {...resize}>
                  Resize {widget.title}
                </button>
              </Card>
            </article>
          )}
        </WidgetGrid>
      </>
    );
  }

  try {
    act(() => render(<Example />, host));
    const widget = host.querySelector('article')!;
    const [resize, count] = widget.querySelectorAll('button');
    expect(widget.style.gridColumn).toBe('1 / span 4');
    expect(widget.style.gridRow).toBe('1 / span 3');
    act(() => count.click());
    act(() => host.querySelector('button')!.click());
    expect(host.querySelector('article')).toBe(widget);
    expect(count.textContent).toBe('Count 1');
    expect(resize.textContent).toBe('Resize Net profit');
    act(() =>
      resize.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
      ),
    );
    const edited = { ...desktop, title: 'Net profit', width: 4, height: 4 };
    expect(onChange).toHaveBeenLastCalledWith([edited], {
      item: edited,
      action: 'resize',
      breakpoint: 'phone',
    });
  } finally {
    act(() => render(null, host));
    host.remove();
  }
});

it('fills only the omitted dimension and keeps it automatic through a move', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const items = [
    { title: 'Fixed', width: 4, height: 2 },
    { title: 'Flexible', height: 2, gapFill: 'off' as const },
  ];
  const onChange = vi.fn();

  function Example() {
    const [layout, setLayout] = useState(items);
    return (
      <WidgetGrid
        layout={layout}
        options={{ stackBelow: 0, float: true }}
        onLayoutChange={(next) => {
          onChange(next);
          setLayout(next);
        }}
      >
        {(widget, { root, move }) => (
          <article {...root} aria-label={widget.title}>
            <button type="button" {...move}>
              Move
            </button>
          </article>
        )}
      </WidgetGrid>
    );
  }

  try {
    act(() => render(<Example />, host));
    const fixed = host.querySelector<HTMLElement>('[aria-label="Fixed"]')!;
    const flex = host.querySelector<HTMLElement>('[aria-label="Flexible"]')!;
    expect(fixed.style.gridColumn).toBe('1 / span 4');
    expect(flex.style.gridColumn).toBe('5 / span 8');
    act(() =>
      flex
        .querySelector('button')!
        .dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        ),
    );
    expect(flex.style.gridRow).toBe('2 / span 2');
    expect(flex.style.gridColumn).toBe('5 / span 8');
    expect(onChange.mock.lastCall?.[0][1]).toEqual({
      title: 'Flexible',
      x: 4,
      y: 1,
      height: 2,
      gapFill: 'off',
    });
  } finally {
    act(() => render(null, host));
    host.remove();
  }
});

it('preserves the grid class and current callback and paints replaced card roots', () => {
  const host = document.createElement('div');
  const layout = [{ title: 'Orders', x: 2, y: 4, width: 4, height: 3 }];
  const options = { stackBelow: 0 };
  const first = vi.fn(),
    latest = vi.fn();
  function show(
    tag: 'article' | 'section',
    onLayoutChange: () => void,
    className: string,
  ) {
    const Root = tag;
    act(() =>
      render(
        <WidgetGrid
          layout={layout}
          options={options}
          className={className}
          onLayoutChange={onLayoutChange}
        >
          {(_, b) => (
            <Root {...b.root}>
              <button {...b.move}>Move</button>
            </Root>
          )}
        </WidgetGrid>,
        host,
      ),
    );
  }
  try {
    show('article', first, 'initial');
    const grid = host.firstElementChild!;
    const listener = vi.spyOn(grid, 'removeEventListener');
    show('article', latest, 'changed');
    expect(grid.classList.contains('rv-dashboard')).toBe(true);
    expect(listener).not.toHaveBeenCalled();
    host
      .querySelector('button')!
      .dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
    show('section', latest, 'changed');
    expect(host.querySelector('section')!.style.gridRow).toBe('5 / span 3');
  } finally {
    act(() => render(null, host));
  }
});

it('reports blocked keyboard gestures and exposes only the configured resize edges', () => {
  const host = document.createElement('div');
  const announce = vi.fn();
  const onLayoutChange = vi.fn();
  const layout = [
    {
      title: 'Profit',
      x: 0,
      y: 0,
      width: 3,
      height: 1,
      resizeHandles: ['s'] as const,
    },
    {
      title: 'Budget',
      x: 3,
      y: 0,
      width: 3,
      height: 1,
      resizeHandles: ['s'] as const,
    },
  ];
  try {
    act(() =>
      render(
        <WidgetGrid
          layout={layout}
          getKey={(item) => item.title}
          options={{ stackBelow: 0, collision: 'prevent', announce }}
          onLayoutChange={onLayoutChange}
        >
          {(widget, { root, move }) => (
            <article {...root}>
              <button {...move}>{widget.title}</button>
              <button data-rv-resize="e">Resize width</button>
              <button data-rv-resize="s">Resize height</button>
            </article>
          )}
        </WidgetGrid>,
        host,
      ),
    );
    const [move, width, height] = host.querySelectorAll('button');
    function key(control: Element, action: string) {
      control.dispatchEvent(
        new KeyboardEvent('keydown', { key: action, bubbles: true }),
      );
    }
    expect(width.hasAttribute('data-rv-resize-edge-hidden')).toBe(true);
    key(width, 'ArrowRight');
    expect(onLayoutChange).not.toHaveBeenCalled();
    key(move, 'ArrowRight');
    expect(announce).toHaveBeenLastCalledWith({
      action: 'move',
      status: 'blocked',
      id: 'Profit',
      blocker: 'Budget',
      displaced: [],
    });
    key(height, 'ArrowDown');
    expect(onLayoutChange).toHaveBeenCalledOnce();
    expect(announce).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: 'resize',
        status: 'changed',
        id: 'Profit',
        box: expect.objectContaining({ height: 2 }),
      }),
    );
  } finally {
    act(() => render(null, host));
  }
});
