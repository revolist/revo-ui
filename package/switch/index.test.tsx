// @vitest-environment happy-dom
import { h, render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Switch } from '.';

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
});

describe('Switch', () => {
  it('applies a portable preset while explicit props take precedence', () => {
    const host = document.createElement('div');
    document.body.append(host);
    render(
      <Switch
        checked
        label="Enabled"
        onChange={() => {}}
        preset={{
          className: 'custom-switch',
          props: { labelPosition: 'after' },
        }}
        className="instance"
        labelPosition="before"
      />,
      host,
    );
    const control = host.querySelector<HTMLButtonElement>('.rv-switch');
    expect(control?.classList.contains('custom-switch')).toBe(true);
    expect(control?.classList.contains('instance')).toBe(true);
    expect(control?.getAttribute('data-state')).toBe('checked');
    expect(control?.firstElementChild?.getAttribute('data-part')).toBe('label');
    expect(
      control?.querySelector('[data-part="track"] [data-part="thumb"]'),
    ).toBeTruthy();
  });

  it('owns the shared accessible switch markup and state', () => {
    const host = document.createElement('div');
    const onChange = vi.fn();
    document.body.append(host);

    render(
      <Switch
        checked={false}
        label="Include blanks"
        className="consumer-layout"
        onChange={onChange}
      />,
      host,
    );

    const control = host.querySelector<HTMLButtonElement>('.rv-switch');
    expect(control?.classList.contains('consumer-layout')).toBe(true);
    expect(control?.getAttribute('role')).toBe('switch');
    expect(control?.getAttribute('aria-checked')).toBe('false');
    expect(control?.getAttribute('aria-label')).toBe('Include blanks');
    expect(
      control?.querySelector('.rv-switch-track .rv-switch-thumb'),
    ).toBeTruthy();

    control?.click();
    expect(onChange).toHaveBeenCalledWith(true);
    const keydown = new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    control?.dispatchEvent(keydown);
    expect(keydown.defaultPrevented).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it('supports trailing labels, disabled state, and native keyboard activation', () => {
    const host = document.createElement('div');
    const onChange = vi.fn();
    document.body.append(host);

    render(
      <Switch
        checked
        label="Rolling"
        labelPosition="after"
        disabled
        onChange={onChange}
      />,
      host,
    );

    const control = host.querySelector<HTMLButtonElement>('.rv-switch');
    expect(control?.disabled).toBe(true);
    expect(control?.querySelector('.rv-switch-label')?.textContent).toBe(
      'Rolling',
    );
    expect(
      control?.firstElementChild?.classList.contains('rv-switch-track'),
    ).toBe(true);
    control?.dispatchEvent(
      new KeyboardEvent('keydown', { key: ' ', bubbles: true }),
    );
    expect(onChange).not.toHaveBeenCalled();
  });
});

it('marks the switch root as a preset boundary', () => {
  const host = document.createElement('div');
  render(<Switch label="Enabled" checked={false} onChange={() => {}} />, host);
  expect(host.querySelector('[role="switch"]')?.getAttribute('data-part')).toBe(
    'root',
  );
  render(null, host);
});

it('reports changes immediately and notifies separately after a controlled animation', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const change = vi.fn();
  const complete = vi.fn();
  const animation = {
    onfinish: null as null | (() => void),
    finished: Promise.resolve(),
    cancel: vi.fn(),
  };
  const original = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(
    () => animation,
  ) as unknown as typeof HTMLElement.prototype.animate;
  try {
    const show = (checked: boolean) =>
      render(
        <Switch
          label="Enabled"
          checked={checked}
          onChange={(next) => {
            change(next);
            show(next);
          }}
          onSelectionAnimationEnd={complete}
        />,
        host,
      );
    show(false);
    host.querySelector<HTMLButtonElement>('[role="switch"]')!.click();
    expect(change).toHaveBeenCalledExactlyOnceWith(true);
    expect(
      host.querySelector('[role="switch"]')?.getAttribute('aria-checked'),
    ).toBe('true');
    expect(complete).not.toHaveBeenCalled();
    animation.onfinish!();
    expect(complete).toHaveBeenCalledExactlyOnceWith(true);
  } finally {
    HTMLElement.prototype.animate = original;
    render(null, host);
  }
});

it('waits for the thumb transition as well as the settle animation', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const complete = vi.fn();
  let finishTransition!: () => void;
  const transition = {
    transitionProperty: 'inset-inline-start',
    playState: 'running',
    finished: new Promise<void>((resolve) => {
      finishTransition = resolve;
    }),
  } as Animation;
  const animation = {
    onfinish: null as null | (() => void),
    finished: Promise.resolve(),
    cancel: vi.fn(),
  };
  const original = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(
    () => animation,
  ) as unknown as typeof HTMLElement.prototype.animate;
  try {
    const show = (checked: boolean) =>
      render(
        <Switch
          label="Enabled"
          checked={checked}
          onChange={show}
          onSelectionAnimationEnd={complete}
          preset={{ motion: { settle: { duration: 20 } } }}
        />,
        host,
      );
    show(false);
    const button = host.querySelector<HTMLButtonElement>('[role="switch"]')!;
    const thumb = button.querySelector<HTMLElement>('.rv-switch-thumb')!;
    vi.spyOn(thumb, 'getAnimations').mockReturnValue([transition]);
    button.click();
    animation.onfinish!();
    expect(complete).not.toHaveBeenCalled();
    finishTransition();
    await vi.waitFor(() =>
      expect(complete).toHaveBeenCalledExactlyOnceWith(true),
    );
  } finally {
    HTMLElement.prototype.animate = original;
    render(null, host);
  }
});

it('keeps changes immediate and skips animation completion when motion is off', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const change = vi.fn();
  const complete = vi.fn();
  const show = (checked: boolean) =>
    render(
      <Switch
        label="Enabled"
        checked={checked}
        onChange={(next) => {
          change(next);
          show(next);
        }}
        onSelectionAnimationEnd={complete}
        preset={{ motion: { settle: { enabled: false } } }}
      />,
      host,
    );
  show(false);
  host.querySelector<HTMLButtonElement>('[role="switch"]')!.click();
  expect(change).toHaveBeenCalledExactlyOnceWith(true);
  expect(complete).not.toHaveBeenCalled();
  render(null, host);
});

it('does not report completion when the thumb transition is cancelled', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const complete = vi.fn();
  let cancelTransition!: (reason?: unknown) => void;
  const transition = {
    transitionProperty: 'inset-inline-start',
    playState: 'running',
    finished: new Promise<void>((_, reject) => {
      cancelTransition = reject;
    }),
  } as Animation;
  const animation = {
    onfinish: null as null | (() => void),
    finished: Promise.resolve(),
    cancel: vi.fn(),
  };
  const original = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(
    () => animation,
  ) as unknown as typeof HTMLElement.prototype.animate;
  try {
    const show = (checked: boolean) =>
      render(
        <Switch
          label="Enabled"
          checked={checked}
          onChange={show}
          onSelectionAnimationEnd={complete}
        />,
        host,
      );
    show(false);
    const thumb = host.querySelector<HTMLElement>('.rv-switch-thumb')!;
    vi.spyOn(thumb, 'getAnimations').mockReturnValue([transition]);
    host.querySelector<HTMLButtonElement>('[role="switch"]')!.click();
    animation.onfinish!();
    cancelTransition(new Error('cancelled'));
    await Promise.resolve();
    await Promise.resolve();
    expect(complete).not.toHaveBeenCalled();
  } finally {
    HTMLElement.prototype.animate = original;
    render(null, host);
  }
});
