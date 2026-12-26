import {
  acceptsEscape,
  consumeEscape,
  registerDismissalLayer,
} from './dismissal-layer';
import { ownsPopupTarget } from './popup-ownership';
import type { PopupDismissDetails } from '../behaviors/interaction';
import type { PopoverOptions } from './popover-controller';

type PressTarget = 'content' | 'anchor' | 'outside';

function findClosedRoots(elements: readonly Element[]): Set<ShadowRoot> {
  const roots = new Set<ShadowRoot>();
  for (const element of elements) {
    let node: Node = element;
    while (true) {
      const root = node.getRootNode();
      if (!('host' in root)) {
        break;
      }
      const shadow = root as ShadowRoot;
      if (shadow.mode === 'closed') {
        roots.add(shadow);
      }
      node = shadow.host;
    }
  }
  return roots;
}

function pressTarget(
  event: Event,
  { anchor, content }: PopoverOptions,
): PressTarget {
  const path = event.composedPath();
  if (path.includes(content)) {
    return 'content';
  }
  if (path.includes(anchor)) {
    return 'anchor';
  }
  return ownsPopupTarget(content, event.target as Node | null)
    ? 'content'
    : 'outside';
}

/** Routes Escape and outside presses to the popup owning the current layer. */
export function bindPopoverDismissal(
  options: PopoverOptions,
  dismiss: (details: PopupDismissDetails) => void,
): () => void {
  const { anchor, content } = options;
  const document = anchor.ownerDocument;
  const layer = registerDismissalLayer(content, anchor);
  const releaseOutside = watchOutsidePress(options, dismiss, layer);

  function keyboard(event: KeyboardEvent) {
    if (
      !layer.isTop() ||
      options.closeOnEscape === false ||
      !acceptsEscape(event)
    ) {
      return;
    }
    consumeEscape(event);
    dismiss({
      reason: 'escape',
      source: 'keyboard',
      event,
      restoreFocus: options.restoreFocus !== false,
    });
  }

  // Some compositions stop events at the surface before document bubbling.
  content.addEventListener('keydown', keyboard);
  document.addEventListener('keydown', keyboard);
  return () => {
    layer.release();
    releaseOutside();
    content.removeEventListener('keydown', keyboard);
    document.removeEventListener('keydown', keyboard);
  };
}
function watchOutsidePress(
  options: PopoverOptions,
  dismiss: (details: PopupDismissDetails) => void,
  layer: ReturnType<typeof registerDismissalLayer>,
): () => void {
  const { anchor, content } = options;
  const document = anchor.ownerDocument;
  const closedRoots = findClosedRoots([anchor, content]);
  const shadowTargets = new WeakMap<Event, PressTarget>();

  function insideShadow(event: Event) {
    const target = pressTarget(event, options);
    if (target !== 'outside') {
      shadowTargets.set(event, target);
    }
  }

  function outside(event: Event) {
    if (!layer.isTop() || options.closeOnOutside === false) {
      return;
    }
    const target = pressTarget(event, options);
    const path = event.composedPath();
    if (
      !path.includes(content) &&
      [...closedRoots].some((root) => path.includes(root.host))
    ) {
      // An owned host can hide an anchor press from the document. Let the
      // inner listener identify the anchor and keep ownership as a fallback.
      document.defaultView?.setTimeout(() => {
        if (layer.isTop()) {
          dismissPress(
            options,
            dismiss,
            event,
            shadowTargets.get(event) ?? target,
          );
        }
      }, 0);
      return;
    }
    dismissPress(options, dismiss, event, target);
  }

  document.addEventListener('pointerdown', outside, true);
  for (const root of closedRoots) {
    root.addEventListener('pointerdown', insideShadow, true);
  }
  return () => {
    document.removeEventListener('pointerdown', outside, true);
    for (const root of closedRoots) {
      root.removeEventListener('pointerdown', insideShadow, true);
    }
  };
}

function dismissPress(
  options: PopoverOptions,
  dismiss: (details: PopupDismissDetails) => void,
  event: Event,
  target: PressTarget,
) {
  if (
    target === 'content' ||
    (target === 'anchor' && !options.closeOnAnchorPress)
  ) {
    return;
  }
  dismiss({
    reason: target === 'anchor' ? 'anchor-press' : 'outside-press',
    source: 'pointer',
    event,
    restoreFocus: false,
  });
}
