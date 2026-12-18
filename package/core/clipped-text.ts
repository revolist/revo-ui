/**
 * Text of the innermost elements in `root` whose content overflows their box,
 * one per line. Reads layout only for `root` and its descendants.
 */
export function clippedText(root: HTMLElement) {
  const clipped = [root, ...root.querySelectorAll<HTMLElement>('*')].filter(
    (element) =>
      element.textContent?.trim() && element.scrollWidth > element.clientWidth,
  );
  const labels = clipped.filter(
    (element) =>
      !clipped.some((child) => child !== element && element.contains(child)),
  );
  return labels.map((element) => element.textContent!.trim()).join('\n');
}
