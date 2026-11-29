// @vitest-environment happy-dom
import { h, render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SegmentedSwitch, renderSegmentedSwitch } from '.';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('SegmentedSwitch', () => {
  it('renders configurable options, counts, active state, and disabled state', () => {
    const host = document.createElement('div');
    const onChange = vi.fn();
    document.body.append(host);

    render(
      <SegmentedSwitch
        value="cell"
        ariaLabel="Audit scope"
        className="custom-switch"
        itemClassName="custom-item"
        countClassName="custom-count"
        activeClassName="active"
        role="radiogroup"
        options={[
          { value: 'all', label: 'All', count: 4, testId: 'all' },
          {
            value: 'cell',
            label: 'Cell',
            count: 1,
            title: 'Cell scope',
            testId: 'cell',
            id: 'cell-tab',
            ariaControls: 'cell-panel',
          },
          {
            value: 'row',
            label: 'Row',
            count: 2,
            disabled: true,
            testId: 'row',
          },
        ]}
        onChange={onChange}
      />,
      host,
    );

    expect(
      host
        .querySelector('.rv-segmented-switch')
        ?.classList.contains('custom-switch'),
    ).toBe(true);
    expect(
      host.querySelector('[role="radiogroup"]')?.getAttribute('aria-label'),
    ).toBe('Audit scope');
    expect(
      host.querySelector('[data-testid="cell"]')?.classList.contains('active'),
    ).toBe(true);
    expect(
      host.querySelector('[data-testid="cell"]')?.classList.contains('on'),
    ).toBe(true);
    expect(
      host.querySelector('[data-testid="cell"]')?.getAttribute('aria-checked'),
    ).toBe('true');
    expect(
      host.querySelector('[data-testid="cell"]')?.getAttribute('title'),
    ).toBe('Cell scope');
    expect(host.querySelector('[data-testid="cell"]')?.id).toBe('cell-tab');
    expect(
      host.querySelector('[data-testid="cell"]')?.getAttribute('aria-controls'),
    ).toBe('cell-panel');
    expect(
      host.querySelectorAll('.rv-segmented-switch-count.custom-count'),
    ).toHaveLength(3);
    expect(
      host.querySelector<HTMLButtonElement>('[data-testid="row"]')?.disabled,
    ).toBe(true);

    host.querySelector<HTMLButtonElement>('[data-testid="all"]')!.click();
    expect(onChange).toHaveBeenCalledWith(
      'all',
      expect.objectContaining({ value: 'all' }),
      expect.any(MouseEvent),
    );

    host.querySelector<HTMLButtonElement>('[data-testid="cell"]')!.click();
    host.querySelector<HTMLButtonElement>('[data-testid="row"]')!.click();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('supports custom option and count renderers', () => {
    const host = document.createElement('div');
    document.body.append(host);

    render(
      <SegmentedSwitch
        value={1}
        options={[{ value: 1, label: 'One', count: 3 }]}
        onChange={() => undefined}
        renderOption={(option) => <strong>{option.label}</strong>}
        renderCount={(option) => <em>{option.count}</em>}
      />,
      host,
    );

    expect(host.querySelector('strong')?.textContent).toBe('One');
    expect(host.querySelector('em')?.textContent).toBe('3');
  });

  it('uses one roving tab stop and supports Arrow, Home, and End navigation', () => {
    const host = document.createElement('div');
    const onChange = vi.fn();
    document.body.append(host);

    render(
      <SegmentedSwitch
        value="all"
        role="radiogroup"
        options={[
          { value: 'all', label: 'All' },
          { value: 'cell', label: 'Cell', disabled: true },
          { value: 'row', label: 'Row' },
        ]}
        onChange={onChange}
      />,
      host,
    );

    const buttons = [
      ...host.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
    ];
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1]);
    buttons[0].focus();
    buttons[0].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(buttons[2]);
    expect(onChange).toHaveBeenLastCalledWith(
      'row',
      expect.objectContaining({ value: 'row' }),
      expect.any(KeyboardEvent),
    );

    buttons[2].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
    );
    expect(document.activeElement).toBe(buttons[0]);
    buttons[0].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    );
    expect(document.activeElement).toBe(buttons[2]);
  });
});

it('preserves native consumer markers while owning tab events and disabled focus fallback', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onChange = vi.fn();
  render(
    <SegmentedSwitch
      value="first"
      options={[
        {
          value: 'first',
          label: 'First',
          disabled: true,
          buttonAttributes: { 'data-policy': 'first' },
        },
        {
          value: 'second',
          label: 'Second',
          buttonAttributes: {
            'data-policy': 'second',
            'aria-describedby': 'reason',
          },
        },
      ]}
      onChange={onChange}
    />,
    host,
  );
  const first = host.querySelector<HTMLButtonElement>('[data-policy="first"]')!;
  const second = host.querySelector<HTMLButtonElement>(
    '[data-policy="second"]',
  )!;
  expect(first.disabled).toBe(true);
  expect(first.tabIndex).toBe(-1);
  expect(second.tabIndex).toBe(0);
  expect(second.getAttribute('aria-describedby')).toBe('reason');
  second.click();
  expect(onChange).toHaveBeenCalledOnce();
});

it('shares icon-only button layout, localized names, tooltips and group selection semantics', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onChange = vi.fn();
  const draw = (disabled = false) =>
    render(
      <SegmentedSwitch
        role="group"
        iconOnly
        value="board"
        ariaLabel="Vista"
        disabled={disabled}
        options={[
          { value: 'board', label: 'Quadro' },
          { value: 'table', label: 'Tabela', title: 'Abrir tabela' },
        ]}
        renderOption={() => <svg aria-hidden="true" />}
        onChange={onChange}
      />,
      host,
    );
  draw();
  expect(host.querySelector('.rv-segmented-switch--icon-only')).toBeTruthy();
  const [board, table] = [...host.querySelectorAll('button')];
  expect(board.textContent).toBe('');
  expect(board.getAttribute('aria-label')).toBe('Quadro');
  expect(board.title).toBe('Quadro');
  expect(table.title).toBe('Abrir tabela');
  expect(board.getAttribute('aria-pressed')).toBe('true');
  expect(table.getAttribute('aria-pressed')).toBe('false');
  board.click();
  expect(onChange).not.toHaveBeenCalled();
  table.click();
  expect(onChange).toHaveBeenCalledWith(
    'table',
    expect.objectContaining({ value: 'table' }),
    expect.any(MouseEvent),
  );
  draw(true);
  expect(board.disabled).toBe(true);
  expect(table.disabled).toBe(true);
  table.click();
  expect(onChange).toHaveBeenCalledTimes(1);
});

it.each(['tablist', 'radiogroup', 'group'] as const)(
  'serializes ARIA state for generic HTML renderers (%s)',
  (role) => {
    const buttons: Record<string, unknown>[] = [];
    renderSegmentedSwitch(
      (tag, attributes) => {
        if (tag === 'button') buttons.push(attributes);
        return null;
      },
      {
        value: 'a',
        role,
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
        onChange: () => {},
      },
    );
    const state =
      role === 'tablist'
        ? 'aria-selected'
        : role === 'radiogroup'
          ? 'aria-checked'
          : 'aria-pressed';
    expect(buttons.map((button) => button[state])).toEqual(['true', 'false']);
  },
);

it('uses preset defaults while preserving explicit props and item state hooks', () => {
  const host = document.createElement('div');
  render(
    <SegmentedSwitch
      value="a"
      options={[{ value: 'a', label: 'A' }]}
      onChange={() => {}}
      preset={{
        className: 'custom',
        props: { iconOnly: true, disabled: true },
      }}
      disabled={false}
    />,
    host,
  );
  expect(
    host.querySelector('[data-part="root"]')?.classList.contains('custom'),
  ).toBe(true);
  expect(
    host.querySelector('[data-part="item"]')?.getAttribute('data-state'),
  ).toBe('active');
  expect(host.querySelector('button')?.disabled).toBe(false);
  render(null, host);
});

it('animates only the underline for underlined tabs', () => {
  const host = document.createElement('div');
  document.body.append(host);
  let frame: FrameRequestCallback | undefined;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frame = callback;
    return 1;
  });
  const animate = vi.fn(() => ({ onfinish: null, oncancel: null }));
  const originalAnimate = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate =
    animate as unknown as typeof HTMLElement.prototype.animate;
  const options = [
    { value: 'one', label: 'One' },
    { value: 'two', label: 'Two' },
  ];
  const show = (value: string) =>
    render(
      <SegmentedSwitch
        className="rv-tabs--underline"
        value={value}
        options={options}
        onChange={show}
      />,
      host,
    );
  try {
    show('one');
    const buttons = host.querySelectorAll<HTMLButtonElement>('button');
    buttons.forEach((button, index) =>
      vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
        left: index * 50,
        right: index * 50 + 50,
        top: 0,
        bottom: 30,
        width: 50,
        height: 30,
        x: index * 50,
        y: 0,
        toJSON: () => ({}),
      }),
    );
    buttons[1].style.borderBottom = '2px solid rgb(102, 71, 240)';
    buttons[1].click();
    expect(frame).toBeDefined();
    frame!(0);
    const indicator = host.querySelector<HTMLElement>(
      '.rv-segmented-switch-indicator',
    )!;
    expect(indicator.style.height).toBe('2px');
    expect(indicator.style.border).toBe('0px');
    expect(indicator.style.background).toBe('rgb(102, 71, 240)');
  } finally {
    HTMLElement.prototype.animate = originalAnimate;
    vi.unstubAllGlobals();
    render(null, host);
  }
});

it('reports changes immediately and reports completed animations separately', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const change = vi.fn();
  const complete = vi.fn();
  let frame: FrameRequestCallback | undefined;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frame = cb;
    return 1;
  });
  const animation = {
    onfinish: null as null | (() => void),
    oncancel: null as null | (() => void),
    cancel: vi.fn(),
  };
  const original = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(
    () => animation,
  ) as unknown as typeof HTMLElement.prototype.animate;
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ];
  const show = (value: string) =>
    render(
      <SegmentedSwitch
        value={value}
        options={options}
        onSelectionAnimationEnd={complete}
        onChange={(next, option, event) => {
          change(next, option, event?.currentTarget);
          show(next);
        }}
      />,
      host,
    );
  try {
    show('a');
    const buttons = host.querySelectorAll('button');
    buttons.forEach((button, index) =>
      vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
        left: index * 50,
        right: index * 50 + 50,
        top: 0,
        bottom: 30,
        width: 50,
        height: 30,
        x: index * 50,
        y: 0,
        toJSON: () => ({}),
      }),
    );
    buttons[1].click();
    expect(change).toHaveBeenCalledWith('b', options[1], buttons[1]);
    expect(buttons[1].getAttribute('aria-selected')).toBe('true');
    expect(complete).not.toHaveBeenCalled();
    frame!(0);
    animation.onfinish!();
    expect(complete).toHaveBeenCalledExactlyOnceWith('b', options[1]);
  } finally {
    HTMLElement.prototype.animate = original;
    vi.unstubAllGlobals();
    render(null, host);
  }
});

it('does not report an animation when the controlled value rejects a change', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const complete = vi.fn();
  let frame: FrameRequestCallback | undefined;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frame = cb;
    return 1;
  });
  const original = HTMLElement.prototype.animate;
  const animate = vi.fn();
  HTMLElement.prototype.animate =
    animate as unknown as typeof HTMLElement.prototype.animate;
  try {
    render(
      <SegmentedSwitch
        value="a"
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        onChange={() => {}}
        onSelectionAnimationEnd={complete}
      />,
      host,
    );
    host.querySelectorAll('button')[1].click();
    frame!(0);
    expect(animate).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();
  } finally {
    HTMLElement.prototype.animate = original;
    vi.unstubAllGlobals();
    render(null, host);
  }
});

it('commits immediately when selection motion is disabled', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onChange = vi.fn();
  render(
    <SegmentedSwitch
      value="a"
      preset={{ motion: { selection: { enabled: false } } }}
      options={[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]}
      onChange={onChange}
    />,
    host,
  );
  host.querySelectorAll('button')[1].click();
  expect(onChange).toHaveBeenCalledOnce();
  render(null, host);
});

it('reports the change synchronously even when a selection animation is available', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const change = vi.fn();
  const originalAnimate = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(() => ({
    onfinish: null,
    oncancel: null,
  })) as unknown as typeof HTMLElement.prototype.animate;
  try {
    render(
      <SegmentedSwitch
        value="a"
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        onChange={change}
      />,
      host,
    );
    const buttons = host.querySelectorAll('button');
    buttons.forEach((button, index) =>
      vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
        width: 50,
        left: index * 50,
        right: index * 50 + 50,
        top: 0,
        bottom: 30,
        height: 30,
        x: index * 50,
        y: 0,
        toJSON: () => ({}),
      }),
    );
    buttons[1].click();
    expect(change).toHaveBeenCalledOnce();
  } finally {
    HTMLElement.prototype.animate = originalAnimate;
    render(null, host);
  }
});

it('does not emit completion for superseded or unmounted animations', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const completed = vi.fn();
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frames.push(cb);
    return frames.length;
  });
  const animations: Array<{
    onfinish: null | (() => void);
    oncancel: null | (() => void);
    cancel: ReturnType<typeof vi.fn>;
  }> = [];
  const original = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(() => {
    const animation = { onfinish: null, oncancel: null, cancel: vi.fn() };
    animations.push(animation);
    return animation;
  }) as unknown as typeof HTMLElement.prototype.animate;
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
    { value: 'c', label: 'C' },
  ];
  const show = (value: string) =>
    render(
      <SegmentedSwitch
        value={value}
        options={options}
        onChange={show}
        onSelectionAnimationEnd={completed}
      />,
      host,
    );
  try {
    show('a');
    const buttons = host.querySelectorAll('button');
    buttons.forEach((button, index) =>
      vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
        left: index * 50,
        right: index * 50 + 50,
        top: 0,
        bottom: 30,
        width: 50,
        height: 30,
        x: index * 50,
        y: 0,
        toJSON: () => ({}),
      }),
    );
    buttons[1].click();
    frames.shift()!(0);
    buttons[2].click();
    frames.shift()!(0);
    expect(animations[0].cancel).toHaveBeenCalledOnce();
    animations[0].onfinish!();
    expect(completed).not.toHaveBeenCalled();
    animations[1].onfinish!();
    expect(completed).toHaveBeenCalledExactlyOnceWith('c', options[2]);
    buttons[1].click();
    frames.shift()!(0);
    render(null, host);
    animations[2].onfinish!();
    expect(completed).toHaveBeenCalledTimes(1);
  } finally {
    HTMLElement.prototype.animate = original;
    vi.unstubAllGlobals();
    render(null, host);
  }
});

it('does not emit animation completion when motion is disabled', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const change = vi.fn();
  const completed = vi.fn();
  const show = (value: string) =>
    render(
      <SegmentedSwitch
        value={value}
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        preset={{ motion: { selection: { enabled: false } } }}
        onChange={(next) => {
          change(next);
          show(next);
        }}
        onSelectionAnimationEnd={completed}
      />,
      host,
    );
  show('a');
  host.querySelectorAll('button')[1].click();
  expect(change).toHaveBeenCalledExactlyOnceWith('b');
  expect(completed).not.toHaveBeenCalled();
  render(null, host);
});

it('uses the latest completion callback after a controlled re-render', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const oldCallback = vi.fn();
  const newCallback = vi.fn();
  let frame: FrameRequestCallback | undefined;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frame = cb;
    return 1;
  });
  const animation = {
    onfinish: null as null | (() => void),
    oncancel: null,
    cancel: vi.fn(),
  };
  const original = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(
    () => animation,
  ) as unknown as typeof HTMLElement.prototype.animate;
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ];
  const show = (value: string, callback: typeof oldCallback) =>
    render(
      <SegmentedSwitch
        value={value}
        options={options}
        onChange={(next) => show(next, newCallback)}
        onSelectionAnimationEnd={callback}
      />,
      host,
    );
  try {
    show('a', oldCallback);
    host.querySelectorAll('button')[1].click();
    frame!(0);
    animation.onfinish!();
    expect(oldCallback).not.toHaveBeenCalled();
    expect(newCallback).toHaveBeenCalledExactlyOnceWith('b', options[1]);
  } finally {
    HTMLElement.prototype.animate = original;
    vi.unstubAllGlobals();
    render(null, host);
  }
});
