import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { Stepper } from './stepper';
it('updates accessible and segmented progress for non-linear completion', () => {
  const host = document.createElement('div');
  const steps = [
    { id: 'one', label: 'One', completed: false },
    { id: 'two', label: 'Two' },
    { id: 'three', label: 'Three', completed: true },
  ];
  act(() =>
    render(
      <Stepper
        label="Review"
        defaultStep={1}
        showProgress
        progressAppearance="segments"
        steps={steps}
      />,
      host,
    ),
  );
  const progress = host.querySelector('[role=progressbar]')!;
  const segments = host.querySelectorAll(
    '[data-part="progress-segments"] .rv-stepper-progress-segment-list > span',
  );
  expect(progress.getAttribute('aria-valuenow')).toBe('1');
  expect(
    Array.from(segments, (segment) => segment.hasAttribute('data-complete')),
  ).toEqual([false, false, true]);
  act(() =>
    (host.querySelectorAll('nav button')[2] as HTMLButtonElement).click(),
  );
  expect(progress.getAttribute('aria-valuenow')).toBe('1');
  expect(
    Array.from(segments, (segment) => segment.hasAttribute('data-complete')),
  ).toEqual([false, true, false]);
  expect(
    host.querySelector('[data-part="progress-segments"]')?.textContent,
  ).toContain('1/3');
  act(() => render(null, host));
});
it('renders interactive step details outside the step trigger', () => {
  const host = document.createElement('div');
  const clicked = vi.fn();
  act(() =>
    render(
      <Stepper
        label="Route"
        steps={[
          {
            id: 'a',
            label: 'Stop',
            details: <button onClick={clicked}>More</button>,
          },
        ]}
      />,
      host,
    ),
  );
  const detail = host.querySelector('[data-part="step-details"] button')!;
  expect(detail.closest('button')).toBe(detail);
  act(() => detail.click());
  expect(clicked).toHaveBeenCalledOnce();
  act(() => render(null, host));
});
it('shows loading without blocking step selection', () => {
  const host = document.createElement('div');
  act(() =>
    render(
      <Stepper
        label="Review"
        loading
        busyLabel="Vérification"
        steps={[
          { id: 'one', label: 'One' },
          { id: 'two', label: 'Two' },
        ]}
      />,
      host,
    ),
  );
  const buttons = host.querySelectorAll('nav button');
  expect(buttons[0].textContent).toContain('Vérification');
  act(() => buttons[1].click());
  expect(buttons[1].getAttribute('aria-current')).toBe('step');
  expect(buttons[1].querySelector('[data-loading]')).not.toBeNull();
  act(() => render(null, host));
});
it('keeps a requested completed icon and exposes the selected connector style', () => {
  const host = document.createElement('div');
  act(() =>
    render(
      <Stepper
        label="Delivery"
        step={1}
        connector="dashed"
        steps={[
          { id: 'first', label: 'First', icon: 'A', keepIconOnComplete: true },
          { id: 'next', label: 'Next' },
        ]}
      />,
      host,
    ),
  );
  expect(
    host.querySelector('.rv-stepper')?.getAttribute('data-connector'),
  ).toBe('dashed');
  expect(host.querySelector('[data-part="indicator"]')?.textContent).toBe('A');
  act(() => render(null, host));
});
it('supports localized status, explicit non-linear completion, and busy feedback', () => {
  const host = document.createElement('div');
  const steps = [
    {
      id: 'one',
      label: 'One',
      completed: false,
      status: 'À revoir',
      statusTone: 'danger' as const,
    },
    { id: 'two', label: 'Two' },
    { id: 'three', label: 'Three', completed: true, status: 'Approuvé' },
  ];
  act(() =>
    render(
      <Stepper
        label="Revue"
        step={1}
        busy
        busyLabel="Chargement"
        completedLabel="Terminé"
        steps={steps}
      />,
      host,
    ),
  );
  const items = host.querySelectorAll('[data-part="step"]');
  expect(items[0].getAttribute('data-state')).toBe('upcoming');
  expect(
    items[0]
      .querySelector('[data-part="step-status"]')
      ?.getAttribute('data-tone'),
  ).toBe('danger');
  expect(items[2].getAttribute('data-state')).toBe('complete');
  expect(items[2].textContent).toContain('Approuvé');
  expect(items[2].textContent).toContain('Terminé');
  expect(items[1].querySelector('[data-loading]')).not.toBeNull();
  expect(items[1].textContent).toContain('Chargement');
  act(() => render(null, host));
});
it.each([
  'dots',
  'phases',
  'segments',
  'chevrons',
  'cards',
  'breadcrumb',
  'rail',
  'status',
  'bar',
  'tiles',
] as const)(
  'keeps workflow navigation and panels in the %s presentation',
  (appearance) => {
    const host = document.createElement('div');
    document.body.append(host);
    act(() =>
      render(
        <Stepper
          label="Setup"
          appearance={appearance}
          orientation="horizontal"
          showProgress
          progressLabel="Completed steps"
          steps={[
            { id: 'one', label: 'One', content: 'First panel' },
            { id: 'two', label: 'Two', content: 'Second panel' },
          ]}
        />,
        host,
      ),
    );
    expect(
      host.querySelector('.rv-stepper')?.getAttribute('data-appearance'),
    ).toBe(appearance);
    const buttons = host.querySelectorAll('nav button');
    const progress = host.querySelector('[role=progressbar]')!;
    expect(progress.getAttribute('aria-label')).toBe('Completed steps');
    expect(progress.getAttribute('aria-valuenow')).toBe('0');
    act(() => buttons[1].click());
    expect(progress.getAttribute('aria-valuenow')).toBe('1');
    expect(buttons[1].getAttribute('aria-current')).toBe('step');
    expect(
      host.querySelectorAll('[data-part="panel"]')[1].hasAttribute('hidden'),
    ).toBe(false);
    act(() => render(null, host));
    host.remove();
  },
);
it('marks current step and supports keyboard focus and activation', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const change = vi.fn();
  act(() =>
    render(
      <Stepper
        label="Setup"
        value="one"
        steps={[
          { id: 'one', label: 'One' },
          { id: 'two', label: 'Two' },
          { id: 'three', label: 'Three', disabled: true },
        ]}
        onValueChange={change}
      />,
      host,
    ),
  );
  const [one, two] = host.querySelectorAll('button');
  expect(one.getAttribute('aria-current')).toBe('step');
  act(() => {
    one.focus();
    one.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
  });
  expect(document.activeElement).toBe(two);
  act(() => two.click());
  expect(change).toHaveBeenCalledWith('two');
  act(() => render(null, host));
  host.remove();
});

it('notifies selection changes immediately and marker animation completion separately', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const change = vi.fn();
  const complete = vi.fn();
  const steps = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ];
  act(() =>
    render(
      <Stepper
        label="Test"
        steps={steps}
        onStepChange={change}
        onSelectionAnimationEnd={complete}
      />,
      host,
    ),
  );
  act(() => host.querySelectorAll('nav button')[1].click());
  expect(change).toHaveBeenCalledExactlyOnceWith({ step: 1 });
  const marker = host.querySelectorAll('[data-part="indicator"]')[1];
  expect(marker.closest('[data-part="step"]')?.getAttribute('data-state')).toBe(
    'current',
  );
  expect(complete).not.toHaveBeenCalled();
  const event = new Event('animationend', { bubbles: true });
  Object.defineProperty(event, 'animationName', {
    value: 'rv-stepper-marker-pop',
  });
  marker.dispatchEvent(event);
  expect(complete).toHaveBeenCalledExactlyOnceWith({ step: 1 });
  marker.dispatchEvent(event);
  expect(complete).toHaveBeenCalledTimes(1);
  act(() => render(null, host));
  host.remove();
});

it('does not report a cancelled marker animation', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const complete = vi.fn();
  const steps = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ];
  act(() =>
    render(
      <Stepper label="Test" steps={steps} onSelectionAnimationEnd={complete} />,
      host,
    ),
  );
  act(() => host.querySelectorAll('nav button')[1].click());
  const marker = host.querySelectorAll('[data-part="indicator"]')[1];
  const cancel = new Event('animationcancel', { bubbles: true });
  Object.defineProperty(cancel, 'animationName', {
    value: 'rv-stepper-marker-pop',
  });
  const end = new Event('animationend', { bubbles: true });
  Object.defineProperty(end, 'animationName', {
    value: 'rv-stepper-marker-pop',
  });
  marker.dispatchEvent(cancel);
  marker.dispatchEvent(end);
  expect(complete).not.toHaveBeenCalled();
  act(() => render(null, host));
  host.remove();
});
it('lets a scrolling list take focus only while its steps cannot', () => {
  const style = document.createElement('style');
  style.textContent = '.rv-stepper > nav { overflow-x: auto; }';
  document.head.append(style);
  // happy-dom has no layout, so size the content from its text length.
  const scrollWidth = vi
    .spyOn(Element.prototype, 'scrollWidth', 'get')
    .mockImplementation(function (this: Element) {
      return (this.textContent?.length ?? 0) * 8;
    });
  const clientWidth = vi
    .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    .mockReturnValue(240);
  const host = document.createElement('div');
  document.body.append(host);
  const show = (label: string, busy: boolean) =>
    act(() =>
      render(
        <Stepper
          label="Publish application"
          orientation="horizontal"
          busy={busy}
          steps={[
            { id: 'prepare', label: 'Prepare' },
            { id: 'publish', label },
          ]}
        />,
        host,
      ),
    );
  const long = 'Publish the application to every regional storefront';
  show('Publish', true);
  const nav = host.querySelector('nav')!;
  expect(nav.hasAttribute('tabindex')).toBe(false);
  show(long, true);
  expect(nav.getAttribute('tabindex')).toBe('0');
  show(long, false);
  expect(nav.hasAttribute('tabindex')).toBe(false);
  show(long, true);
  show('Publish', true);
  expect(nav.hasAttribute('tabindex')).toBe(false);
  act(() => render(null, host));
  host.remove();
  style.remove();
  scrollWidth.mockRestore();
  clientWidth.mockRestore();
});
