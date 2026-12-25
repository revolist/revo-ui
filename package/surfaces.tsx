import { h } from 'preact';
import { createPreactElement, releasePreactElement } from './preact-mount';
import { inheritColorScheme } from './core/color-scheme';
import { inheritUiMotion } from './core/motion';
import {
  hideTopLayerPopup,
  showTopLayerPopup,
  type TopLayerPopupMode,
} from './core/top-layer-popup';
import {
  createDialogElements,
  getDialogFocusableElements,
  trapDialogFocus,
} from './dialog/dialog.dom';
import { attachDialogDrag } from './dialog/dialog.drag';
import type { DialogHandle, DialogOpenOptions } from './dialog/dialog.types';

import {
  acceptsEscape,
  consumeEscape,
  registerDismissalLayer,
} from './core/dismissal-layer';
import { activeFocus, restoreFocus } from './behaviors/focus-recovery';

const dialogStacks = new WeakMap<Document, HTMLElement[]>();
const inertCounts = new WeakMap<
  Element,
  { count: number; originallyInert: boolean }
>();

function inertBackground(document: Document): () => void {
  const elements = Array.from(document.body.children);
  for (const element of elements) {
    const state = inertCounts.get(element) ?? {
      count: 0,
      originallyInert: element.hasAttribute('inert'),
    };
    state.count++;
    inertCounts.set(element, state);
    element.setAttribute('inert', '');
  }
  return () => {
    for (const element of elements) {
      const state = inertCounts.get(element);
      if (!state || --state.count) continue;
      if (!state.originallyInert) element.removeAttribute('inert');
      inertCounts.delete(element);
    }
  };
}
export interface DialogEnvironment {
  beforeMount?: (root: HTMLElement) => void;
  onOpen?: (options: DialogOpenOptions) => void;
  restoreFocus?: (explicit?: HTMLElement, previous?: HTMLElement) => void;
}

/** Standalone modal lifecycle. Integration hooks belong to the host application. */
export class DialogController {
  private active?: DialogHandle;
  constructor(
    private readonly document: Document,
    private readonly environment: DialogEnvironment = {},
  ) {}
  get isOpen() {
    return !!this.active;
  }
  open(options: DialogOpenOptions): DialogHandle {
    this.close();
    const document = this.document;
    const previous = activeFocus(document) as HTMLElement | null;
    let closed = false;
    let disposeDrag: (() => void) | undefined;
    const releaseContext: (() => void)[] = [];
    let releaseBackground: (() => void) | undefined;
    const stack = dialogStacks.get(document) ?? [];
    dialogStacks.set(document, stack);
    const close = () => {
      if (closed) return;
      closed = true;
      disposeDrag?.();
      for (const release of releaseContext) {
        release();
      }
      releaseBackground?.();
      releasePreactElement(elements.root);
      layer.release();
      const index = stack.indexOf(elements.root);
      const wasTop = index === stack.length - 1;
      if (index !== -1) stack.splice(index, 1);
      if (this.active?.root === elements.root) this.active = undefined;
      try {
        options.onClose?.();
      } finally {
        if (wasTop) {
          if (this.environment.restoreFocus)
            this.environment.restoreFocus(
              options.returnFocus,
              previous ?? undefined,
            );
          else restoreFocus([options.returnFocus, previous]);
        }
      }
    };
    const elements = createDialogElements(document, options, close);
    const handle = { ...elements, close };
    this.environment.beforeMount?.(elements.root);
    releaseContext.push(
      inheritUiMotion(options.returnFocus ?? previous, elements.root),
      inheritColorScheme(previous, elements.root),
    );
    elements.root.addEventListener('mousedown', (event) => {
      if (event.target === elements.root && layer.isTop()) close();
    });
    elements.root.addEventListener('keydown', (event) => {
      if (layer.isTop() && acceptsEscape(event)) {
        consumeEscape(event);
        close();
      } else if (
        stack.at(-1) === elements.root &&
        event.key === 'Tab' &&
        !event.defaultPrevented
      ) {
        trapDialogFocus(elements.root, event);
      }
    });
    releaseBackground = inertBackground(document);
    document.body.append(elements.root);
    stack.push(elements.root);
    const layer = registerDismissalLayer(
      elements.root,
      options.returnFocus ?? previous,
    );
    if (options.draggable !== false)
      disposeDrag = attachDialogDrag({
        target: elements.surface,
        handle: elements.header,
      });
    this.active = handle;
    this.environment.onOpen?.(options);
    queueMicrotask(() => {
      if (!closed && stack.at(-1) === elements.root)
        (getDialogFocusableElements(elements.root)[0] ?? elements.root).focus({
          preventScroll: true,
        });
    });
    return handle;
  }
  close(root?: HTMLElement) {
    if (!root || this.active?.root === root) this.active?.close();
  }
  destroy() {
    this.close();
  }
}

export {
  PopoverController,
  TooltipController,
  createTooltipElement,
  type PopoverOptions,
} from './core/popover-controller';

export { attachMenuKeyboard } from './behaviors/menu';
export { attachResizeHandle, type ResizeOptions } from './behaviors/resize';

export { useTooltip, ControlTooltip } from './core/tooltip';
export {
  prepareTooltipSurface,
  ensureTooltipStyles,
} from './core/tooltip-surface';
export { TooltipText } from './core/tooltip-text';

export * from './core/tooltip-options';
