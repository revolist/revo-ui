import { acceptsEscape } from '../option-list/navigation';

export interface DragSessionOptions {
  readonly onFinish?: (committed: boolean, event?: PointerEvent) => void;
  readonly onMove: (event: PointerEvent) => void;
}

/** Tracks one pointer until release, cancellation, capture loss or window blur. */
export function startDragSession(
  handle: HTMLElement,
  start: PointerEvent,
  { onMove, onFinish }: DragSessionOptions,
): () => void {
  const document = handle.ownerDocument;
  const view = document.defaultView;
  const { pointerId } = start;

  function move(event: PointerEvent) {
    if (event.pointerId === pointerId) {
      onMove(event);
    }
  }

  function end(event: PointerEvent) {
    if (event.pointerId === pointerId) {
      release();
      onFinish?.(event.type === 'pointerup', event);
    }
  }

  function cancelFromKeyboard(event: KeyboardEvent) {
    if (!acceptsEscape(event)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    cancel();
  }

  function cancel() {
    release();
    onFinish?.(false);
  }

  function release() {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', end);
    document.removeEventListener('pointercancel', end);
    handle.removeEventListener('lostpointercapture', end);
    handle.removeEventListener('keydown', cancelFromKeyboard);
    view?.removeEventListener('blur', cancel);
  }

  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  handle.addEventListener('lostpointercapture', end);
  handle.addEventListener('keydown', cancelFromKeyboard);
  view?.addEventListener('blur', cancel);
  return release;
}
