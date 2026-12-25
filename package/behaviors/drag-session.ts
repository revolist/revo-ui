export interface DragSessionOptions {
  readonly onMove: (event: PointerEvent) => void;
}

/** Tracks one pointer until release, cancellation, capture loss or window blur. */
export function startDragSession(
  handle: HTMLElement,
  start: PointerEvent,
  { onMove }: DragSessionOptions,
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
    }
  }

  function release() {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', end);
    document.removeEventListener('pointercancel', end);
    handle.removeEventListener('lostpointercapture', end);
    view?.removeEventListener('blur', release);
  }

  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  handle.addEventListener('lostpointercapture', end);
  view?.addEventListener('blur', release);
  return release;
}
