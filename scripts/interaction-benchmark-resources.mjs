function trackListeners(target) {
  const active = new Map();
  const { addEventListener, removeEventListener } = target;

  function listeners(type, options) {
    const capture = typeof options === 'boolean' ? options : !!options?.capture;
    const key = `${type}:${capture}`;
    const registered = active.get(key) ?? new Set();
    active.set(key, registered);
    return registered;
  }

  target.addEventListener = (type, listener, options) => {
    addEventListener.call(target, type, listener, options);
    if (listener) {
      listeners(type, options).add(listener);
    }
  };
  target.removeEventListener = (type, listener, options) => {
    removeEventListener.call(target, type, listener, options);
    listeners(type, options).delete(listener);
  };
  return () => {
    delete target.addEventListener;
    delete target.removeEventListener;
    return Array.from(active.values()).reduce(
      (count, items) => count + items.size,
      0,
    );
  };
}

function trackResizeObservers() {
  const NativeObserver = window.ResizeObserver;
  const live = new Set();
  window.ResizeObserver = class extends NativeObserver {
    observed = new Set();

    observe(target, options) {
      super.observe(target, options);
      this.observed.add(target);
      live.add(this);
    }

    unobserve(target) {
      super.unobserve(target);
      this.observed.delete(target);
      if (!this.observed.size) {
        live.delete(this);
      }
    }

    disconnect() {
      super.disconnect();
      this.observed.clear();
      live.delete(this);
    }
  };
  return () => {
    window.ResizeObserver = NativeObserver;
    return live.size;
  };
}

export function trackInteractionResources() {
  const documentListeners = trackListeners(document);
  const windowListeners = trackListeners(window);
  const resizeObservers = trackResizeObservers();
  return () => ({
    documentListeners: documentListeners(),
    windowListeners: windowListeners(),
    resizeObservers: resizeObservers(),
  });
}
