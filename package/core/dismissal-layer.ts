export { acceptsEscape } from '../option-list/navigation';

interface Layer {
  surface: HTMLElement;
  anchor?: Element | null;
  dismissWithOwner: boolean;
}

const layers = new WeakMap<Document, Layer[]>();

function containsAnchor(
  surface: HTMLElement,
  anchor?: Element | null,
): boolean {
  for (let node = anchor; node; ) {
    if (surface.contains(node)) {
      return true;
    }
    const root = node.getRootNode();
    node = 'host' in root ? (root as ShadowRoot).host : null;
  }
  return false;
}

/** One document order for modal, editor, and floating surfaces. */
export function registerDismissalLayer(
  surface: HTMLElement,
  anchor?: Element | null,
  dismissWithOwner = false,
) {
  const document = surface.ownerDocument;
  const stack = layers.get(document) ?? [];
  layers.set(document, stack);
  const layer = { surface, anchor, dismissWithOwner };
  // Children may register first when a framework mounts a portalled subtree.
  const descendant = stack.findIndex((entry) =>
    containsAnchor(surface, entry.anchor),
  );
  stack.splice(descendant < 0 ? stack.length : descendant, 0, layer);
  let live = true;

  return {
    isTop: () => live && isTopDismissalLayer(surface),
    // A pointer leaving an editor and its transient child list may commit
    // the editor before the child closes. Escape remains top-layer only.
    allowsOutsidePress: () => {
      if (!live) {
        return false;
      }
      for (let index = stack.length - 1; index >= 0; index--) {
        const candidate = stack[index];
        if (!candidate.surface.isConnected) {
          continue;
        }
        if (candidate === layer) {
          return true;
        }
        if (
          !candidate.dismissWithOwner ||
          !containsAnchor(surface, candidate.anchor)
        ) {
          return false;
        }
      }
      return false;
    },
    release() {
      if (!live) {
        return;
      }
      live = false;
      stack.splice(stack.indexOf(layer), 1);
      if (stack.length === 0) {
        layers.delete(document);
      }
    },
  };
}

export function isTopDismissalLayer(surface: HTMLElement): boolean {
  const stack = layers.get(surface.ownerDocument);
  if (!stack) {
    return false;
  }
  for (let index = stack.length - 1; index >= 0; index--) {
    const candidate = stack[index];
    if (candidate.surface.isConnected) {
      return candidate.surface === surface;
    }
  }
  return false;
}

export function consumeEscape(event: KeyboardEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

/** Native dialogs closer to the key target retain their keyboard defaults. */
export function nativeDialogOwnsKey(
  event: KeyboardEvent,
  surface: HTMLElement,
  anchor?: Element,
): boolean {
  const Dialog = surface.ownerDocument.defaultView?.HTMLDialogElement;
  if (!Dialog) {
    return false;
  }
  const owner = event
    .composedPath()
    .find(
      (target) =>
        target === surface ||
        target === anchor ||
        (target instanceof Dialog && target.open),
    );
  return owner !== undefined && owner !== surface && owner !== anchor;
}
