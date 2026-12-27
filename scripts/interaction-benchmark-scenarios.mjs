import { trackInteractionResources } from './interaction-benchmark-resources.mjs';

const button = (parent) => parent.appendChild(document.createElement('button'));
const fireKey = (target, key) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
const pointer = (kind, clientX = 0) =>
  new PointerEvent(kind, {
    pointerId: 1,
    clientX,
    bubbles: true,
    cancelable: true,
  });

function dropdowns({ root, createDropdownControl }, count) {
  const source = [{ label: 'Open', value: 'open' }];
  const controls = Array.from({ length: count }, () =>
    createDropdownControl(document, { source, value: 'open' }),
  );
  root.append(...controls.map(({ element }) => element));
  const mountedNodes = root.querySelectorAll('*').length;
  for (const control of controls) {
    control.destroy();
    control.element.remove();
  }
  return { controls: count, mountedNodes };
}

function toolbars({ root, attachRovingFocus }, count) {
  const controls = Array.from({ length: count }, () => {
    const host = root.appendChild(document.createElement('div'));
    const item = button(host);
    return {
      host,
      control: attachRovingFocus(host, { items: () => [item] }),
    };
  });
  for (const { host, control } of controls) {
    control.destroy();
    host.remove();
  }
  return { controls: count };
}

function rover({ root, attachRovingFocus }, count) {
  const toolbar = root.appendChild(document.createElement('div'));
  const items = Array.from({ length: count }, () => button(toolbar));
  const focus = attachRovingFocus(toolbar, { items: () => items });
  items[0].focus();
  for (let index = 0; index < 1000; index++) {
    fireKey(document.activeElement, 'ArrowDown');
  }
  if (document.activeElement !== items[1000 % count]) {
    throw new Error('Roving focus did not reach the end of the sequence');
  }
  focus.destroy();
  toolbar.remove();
  return { items: count, keys: 1000 };
}

function logicalNavigation({ optionIndexForKey }) {
  const options = Array.from({ length: 10_000 }, (_, i) => ({
    label: `Item ${i}`,
    disabled: i % 3 === 0,
  }));
  let index = 0;
  for (let operation = 0; operation < 1000; operation++) {
    index = optionIndexForKey('ArrowDown', options, index);
  }
  return { items: options.length, keys: 1000, index };
}

function typeahead({ createTypeahead }) {
  const options = Array.from({ length: 1000 }, (_, index) => ({
    label: index === 940 ? 'Zebra' : `Item ${index}`,
  }));
  let time = 0;
  const search = createTypeahead(() => (time += 1000));
  const key = new KeyboardEvent('keydown', { key: 'z' });
  let index = -1;
  for (let operation = 0; operation < 100; operation++) {
    index = search(key, options, -1, ({ label }) => label);
  }
  if (index !== 940) {
    throw new Error('Typeahead did not match Zebra');
  }
  return { items: options.length, searches: 100 };
}

function restoreActive({ root, restoreFocus }) {
  const target = button(root);
  target.focus();
  let focusCalls = 0;
  const focus = target.focus.bind(target);
  target.focus = (options) => {
    focusCalls++;
    focus(options);
  };
  for (let index = 0; index < 1000; index++) {
    restoreFocus([target]);
  }
  target.remove();
  return { requests: 1000, focusCalls };
}

function restoreDeferred({ root, createFocusRecovery }) {
  const trigger = button(root);
  const target = button(root);
  const focus = createFocusRecovery(document, () => {});
  for (let index = 0; index < 500; index++) {
    trigger.focus();
    focus.request('target');
    focus.bind('target', target)();
    if (document.activeElement !== target) {
      throw new Error('Deferred focus was lost');
    }
  }
  focus.destroy();
  trigger.remove();
  target.remove();
  return { requests: 500 };
}

function popovers({ root, PopoverController }, count, nested) {
  const anchor = button(root);
  const popup = new PopoverController();
  const child = new PopoverController();
  let closes = 0;
  let positions = 0;
  for (let index = 0; index < count; index++) {
    const content = document.createElement('div');
    popup.open({ anchor, content, onClose: () => closes++ });
    if (nested) {
      child.open({
        anchor: button(content),
        content: document.createElement('div'),
        onClose: () => closes++,
      });
      document.dispatchEvent(new Event('scroll', { bubbles: true }));
      positions += 2;
      child.close(false);
    }
    popup.close(false);
  }
  anchor.remove();
  return { closes, scrollRepositions: positions };
}

function pointerMoves({ root, attachResizeHandle, startDragSession }, resize) {
  const target = button(root);
  let notifications = 0;
  const start = pointer('pointerdown');
  const onMove = () => notifications++;
  const dispose = resize
    ? attachResizeHandle(target, {
        label: 'Width',
        value: 100,
        onChange: onMove,
      })
    : startDragSession(target, start, { onMove });
  if (resize) {
    target.dispatchEvent(start);
  }
  for (let index = 0; index < 1000; index++) {
    target.dispatchEvent(pointer('pointermove', index));
  }
  target.dispatchEvent(pointer('pointercancel'));
  target.dispatchEvent(pointer('pointermove', 1001));
  dispose();
  target.remove();
  if (notifications !== 1000) {
    throw new Error('Unexpected pointer notification count');
  }
  return { notifications };
}

async function agents({ createRevoAgent, defineAgentAction }, count) {
  const agent = createRevoAgent();
  let executions = 0;
  const sync = defineAgentAction(
    { description: 'Select' },
    (value) => value,
    () => ++executions,
  );
  const async = defineAgentAction(
    { description: 'Validate' },
    (value) => value,
    async () => ++executions,
  );
  const dispose = Array.from({ length: count }, (_, id) =>
    agent.register(String(id), {
      label: 'Control',
      snapshot: () => ({ value: id }),
      actions: { sync, async },
    }),
  );
  for (let index = 0; index < 10; index++) {
    agent.snapshot();
  }
  for (let index = 0; index < 100; index++) {
    const request = { control: String(index), input: index };
    await agent.execute({ ...request, action: 'sync' });
    await agent.execute({ ...request, action: 'async' });
  }
  dispose.forEach((release) => release());
  if (agent.snapshot().length) {
    throw new Error('The agent retained disposed controls');
  }
  return { controls: count, snapshots: 10, executions };
}

const scenarios = [
  ['mount-dropdowns-100', dropdowns, 100],
  ['mount-roving-controls-1000', toolbars, 1000],
  ['navigate-roving-100', rover, 100],
  ['navigate-roving-1000', rover, 1000],
  ['navigate-logical-10000', logicalNavigation],
  ['typeahead-1000', typeahead],
  ['restore-active-1000', restoreActive],
  ['restore-deferred-500', restoreDeferred],
  ['cycle-popovers-500', popovers, 500, false],
  ['nested-popovers-50', popovers, 50, true],
  ['drag-moves-1000', pointerMoves, false],
  ['resize-moves-1000', pointerMoves, true],
  ['agent-controls-100', agents, 100],
  ['agent-controls-1000', agents, 1000],
];

export async function measureInteractions(
  api,
  { names = [], trackResources = false } = {},
) {
  const selected = names.length
    ? scenarios.filter(([name]) => names.includes(name))
    : scenarios;
  if (
    names.some(
      (name) => !selected.some(([selectedName]) => name === selectedName),
    )
  ) {
    throw new Error(
      `Unknown scenario. Valid names: ${scenarios.map(([name]) => name).join(', ')}`,
    );
  }
  const results = {};
  const root = document.body.appendChild(document.createElement('main'));
  const fixture = { ...api, root };
  const initialNodes = document.body.querySelectorAll('*').length;
  try {
    for (const [name, run, ...args] of selected) {
      const audit = trackResources ? trackInteractionResources() : undefined;
      const time = performance.now();
      let counts, resources;
      try {
        counts = await run(fixture, ...args);
      } finally {
        resources = audit?.();
      }
      const ms = performance.now() - time;
      const remaining =
        document.body.querySelectorAll('*').length - initialNodes;
      if (remaining !== 0) {
        throw new Error(`${name} left ${remaining} DOM nodes`);
      }
      results[name] = { ms, ...counts, resources };
    }
    return results;
  } finally {
    root.remove();
  }
}
