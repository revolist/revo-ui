type FocusRoot = Document | ShadowRoot;

/** Resolves focus inside open shadow roots in the owning document or root. */
export function activeFocus(root: FocusRoot): Element | null {
  let active = root.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

function isFocused(target: Element): boolean {
  const root = target.getRootNode();
  return 'activeElement' in root && root.activeElement === target;
}

function focusTarget(target: HTMLElement | SVGElement | null | undefined) {
  if (!target?.isConnected || target.matches(':disabled')) {
    return false;
  }
  if (isFocused(target)) {
    return true;
  }
  target.focus({ preventScroll: true });
  return isFocused(target);
}

/** Focus an available target, trying fallbacks if a target rejects focus. */
export function restoreFocus(
  targets: readonly (HTMLElement | SVGElement | null | undefined)[],
): boolean {
  return targets.some(focusTarget);
}

function watchFocus(root: FocusRoot, document: Document, cancel: () => void) {
  const roots = new Set([root, document]);
  // Moving focus within a shadow tree does not dispatch focusin to its host.
  for (
    let scope = activeFocus(root)?.getRootNode();
    scope && 'host' in scope;
    scope = (scope as ShadowRoot).host.getRootNode()
  ) {
    roots.add(scope as ShadowRoot);
  }
  for (const scope of roots) {
    scope.addEventListener('focusin', cancel, true);
  }
  document.addEventListener('pointerdown', cancel, true);
  return () => {
    for (const scope of roots) {
      scope.removeEventListener('focusin', cancel, true);
    }
    document.removeEventListener('pointerdown', cancel, true);
  };
}

interface FocusBinding<Key> {
  readonly key: Key;
  readonly element: HTMLElement;
}

interface FocusTargets<Key> {
  byKey: Map<Key, FocusBinding<Key>>;
  byElement: WeakMap<HTMLElement, FocusBinding<Key>>;
}

function registerTarget<Key>(
  document: Document,
  targets: FocusTargets<Key>,
  key: Key,
  element: HTMLElement,
) {
  if (element.ownerDocument !== document) {
    throw new Error('Focus targets must belong to the owning document.');
  }
  const { byKey, byElement } = targets;
  const previous = byElement.get(element);
  // A renderer can recycle the element before releasing its previous ref.
  if (previous && byKey.get(previous.key) === previous) {
    byKey.delete(previous.key);
  }
  const binding = { key, element };
  byKey.set(key, binding);
  byElement.set(element, binding);
  return () => {
    if (byKey.get(key) === binding) {
      byKey.delete(key);
    }
    if (byElement.get(element) === binding) {
      byElement.delete(element);
    }
  };
}

interface FocusRequest<Key> {
  key: Key;
  release?: () => void;
}

/** Per-widget focus requests for targets that may mount after a render. */
export function createFocusRecovery<Key>(
  root: FocusRoot,
  reveal: (key: Key) => void,
) {
  const document = root.ownerDocument ?? (root as Document);
  const targets: FocusTargets<Key> = {
    byKey: new Map(),
    byElement: new WeakMap(),
  };
  let pending: FocusRequest<Key> | undefined;
  let destroyed = false;

  function cancel() {
    pending?.release?.();
    pending = undefined;
  }

  function refresh(): boolean {
    const request = pending;
    const focused =
      !!request && focusTarget(targets.byKey.get(request.key)?.element);
    if (focused && pending === request) {
      cancel();
    }
    return focused;
  }

  function requestFocus(key: Key) {
    if (destroyed) {
      return;
    }
    cancel();
    const request: FocusRequest<Key> = { key };
    pending = request;
    const target = targets.byKey.get(key)?.element;
    if (target?.isConnected) {
      const currentFocus = () => activeFocus(root) ?? activeFocus(document);
      const before = currentFocus();
      const focused = refresh();
      if (pending === request && before !== currentFocus()) {
        cancel();
      }
      if (pending === request) {
        request.release = watchFocus(root, document, cancel);
      }
      return focused;
    }
    request.release = watchFocus(root, document, cancel);
    try {
      reveal(key);
    } catch (error) {
      if (pending === request) {
        cancel();
      }
      throw error;
    }
  }

  return {
    request: requestFocus,
    bind(key: Key, element: HTMLElement) {
      if (destroyed) {
        return () => {};
      }
      const unbind = registerTarget(document, targets, key, element);
      if (pending && targets.byKey.get(pending.key)?.element === element) {
        refresh();
      }
      return unbind;
    },
    /** Retry after an already-bound target becomes connected or enabled. */
    refresh,
    cancel,
    destroy() {
      destroyed = true;
      cancel();
      targets.byKey.clear();
    },
  };
}
