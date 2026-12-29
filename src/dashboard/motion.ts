import { useLayoutEffect, useRef } from 'preact/hooks';
import { getUiMotionDuration, isUiMotionEnabled } from '@revolist/ui/motion';
import type { DashboardWidget } from '@revolist/ui/native';

function elements(grid: HTMLElement) {
  return grid.querySelectorAll<HTMLElement>(':scope > [data-rv-widget]');
}

function origin(node: HTMLElement, container: DOMRect) {
  const box = node.getBoundingClientRect();
  return { x: box.left - container.left, y: box.top - container.top, box };
}

function exit(node: HTMLElement, container: HTMLElement) {
  const view = node.cloneNode(true) as HTMLElement;
  const { x, y, box } = origin(node, container.getBoundingClientRect());
  view.inert = true;
  view.setAttribute('aria-hidden', 'true');
  view.dataset.salesExit = '';
  view.removeAttribute('data-rv-widget');
  view.removeAttribute('id');
  view
    .querySelectorAll('[id]')
    .forEach((element) => element.removeAttribute('id'));
  Object.assign(view.style, {
    position: 'absolute',
    left: x + 'px',
    top: y + 'px',
    width: box.width + 'px',
    height: box.height + 'px',
    margin: '0',
    pointerEvents: 'none',
    zIndex: '2',
  });
  container.append(view);
  const animation = view.animate(
    [
      { opacity: 1, scale: '1' },
      { opacity: 0, scale: '.74' },
    ],
    { duration: getUiMotionDuration(node, 'exit', 140), easing: 'ease-in' },
  );
  void animation.finished.then(
    () => view.remove(),
    () => view.remove(),
  );
  return animation;
}

function enter(
  node: HTMLElement,
  before: ReturnType<typeof origin> | undefined,
  bounds: DOMRect,
) {
  const after = origin(node, bounds);
  const x = before ? before.x - after.x : 0;
  const y = before ? before.y - after.y : 0;
  if (before && Math.abs(x) < 1 && Math.abs(y) < 1) {
    return;
  }
  const frames = before
    ? [{ translate: x + 'px ' + y + 'px' }, { translate: '0px 0px' }]
    : [
        { opacity: 0, translate: '0px 6px' },
        { opacity: 1, translate: '0px 0px' },
      ];
  return node.animate(frames, {
    duration: getUiMotionDuration(node, 'normal', 160),
    easing: 'ease-out',
  });
}

export function useWidgetMotion() {
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef<{
    poses: Map<string, ReturnType<typeof origin>>;
    placed?: string;
  }>();
  const animations = useRef(new Set<Animation>());
  const moving = useRef(new WeakMap<HTMLElement, Animation>());
  useLayoutEffect(
    () => () => animations.current.forEach((animation) => animation.cancel()),
    [],
  );

  function remember(animation: Animation) {
    animations.current.add(animation);
    const forget = () => animations.current.delete(animation);
    void animation.finished.then(forget, forget);
  }
  function capture(next: readonly DashboardWidget[], placed?: string) {
    const host = grid.current;
    if (!host?.animate || !isUiMotionEnabled(host) || !host.parentElement) {
      previous.current = undefined;
      return;
    }
    const bounds = host.getBoundingClientRect();
    const stays = new Set(next.map((widget) => widget.id));
    const poses = new Map<string, ReturnType<typeof origin>>();
    for (const node of elements(host)) {
      const id = node.dataset.rvWidget!;
      if (stays.has(id)) {
        poses.set(id, origin(node, bounds));
      } else {
        remember(exit(node, host.parentElement));
      }
    }
    previous.current = { poses, placed };
  }

  function play() {
    const host = grid.current;
    const frame = previous.current;
    previous.current = undefined;
    if (!host || !frame || !isUiMotionEnabled(host)) {
      return;
    }
    const bounds = host.getBoundingClientRect();
    for (const node of elements(host)) {
      moving.current.get(node)?.cancel();
      const id = node.dataset.rvWidget!;
      if (id === frame.placed) {
        continue;
      }
      const animation = enter(node, frame.poses.get(id), bounds);
      if (!animation) {
        continue;
      }
      moving.current.set(node, animation);
      remember(animation);
    }
  }

  return { grid, capture, play };
}
