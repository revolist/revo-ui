/** Resolves focus inside open shadow roots in the owning document. */
export function activeFocus(document: Document): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

/** Focus an available target, trying fallbacks if a target rejects focus. */
export function restoreFocus(
  targets: readonly (HTMLElement | SVGElement | null | undefined)[],
): boolean {
  for (const target of targets) {
    if (!target?.isConnected || target.matches(':disabled')) {
      continue;
    }
    target.focus({ preventScroll: true });
    const root = target.getRootNode();
    if ('activeElement' in root && root.activeElement === target) {
      return true;
    }
  }
  return false;
}

/** Per-widget focus requests for targets that may mount after a render. */
export function createFocusRecovery<Key>(
  document: Document,
  reveal: (key: Key) => void,
) {
  const mounted = new Map<Key, HTMLElement>();
  let pending: { key: Key } | undefined;

  function cancel() {
    pending = undefined;
    document.removeEventListener('focusin', cancel, true);
    document.removeEventListener('pointerdown', cancel, true);
  }

  function focus(target: HTMLElement) {
    cancel();
    return restoreFocus([target]);
  }

  return {
    request(key: Key) {
      cancel();
      const target = mounted.get(key);
      if (target?.isConnected) {
        return focus(target);
      }
      const request = { key };
      pending = request;
      document.addEventListener('focusin', cancel, true);
      document.addEventListener('pointerdown', cancel, true);
      try {
        reveal(key);
      } catch (error) {
        if (pending === request) {
          cancel();
        }
        throw error;
      }
    },
    bind(key: Key, element: HTMLElement) {
      if (element.ownerDocument !== document) {
        throw new Error('Focus targets must belong to the owning document.');
      }
      mounted.set(key, element);
      if (pending && Object.is(pending.key, key) && element.isConnected) {
        focus(element);
      }
      return () => {
        if (mounted.get(key) === element) {
          mounted.delete(key);
        }
      };
    },
    cancel,
    destroy() {
      cancel();
      mounted.clear();
    },
  };
}
