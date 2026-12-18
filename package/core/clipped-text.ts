/**
 * Text of the innermost elements in `root` whose content overflows their box,
 * one per line. Reads layout only for `root` and its descendants. With
 * `ellipsis`, only elements that cut their text with an ellipsis count, so a
 * row of tags that scrolls sideways does not.
 */
export function clippedText(root: HTMLElement, { ellipsis = false } = {}) {
  const view = root.ownerDocument.defaultView;
  const clipped = [root, ...root.querySelectorAll<HTMLElement>('*')].filter(
    (element) =>
      element.textContent?.trim() &&
      element.scrollWidth > element.clientWidth &&
      (!ellipsis ||
        view?.getComputedStyle(element).textOverflow === 'ellipsis'),
  );
  const labels = clipped.filter(
    (element) =>
      !clipped.some((child) => child !== element && element.contains(child)),
  );
  return labels.map((element) => element.textContent!.trim()).join('\n');
}
