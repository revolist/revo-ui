/** Includes semantic popups and auxiliary controls sharing their portalled surface. */
export function ownsPopupTarget(
  root: HTMLElement | null | undefined,
  target: Node | null,
): boolean {
  if (!root || !target) return false;
  const visited = new Set<HTMLElement>();
  const owns = (surface: HTMLElement): boolean => {
    if (visited.has(surface)) return false;
    visited.add(surface);
    if (surface.contains(target)) return true;
    const selector = '[aria-controls], [data-rv-popup-controls]';
    const triggers = [
      ...(surface.matches(selector) ? [surface] : []),
      ...surface.querySelectorAll<HTMLElement>(selector),
    ];
    for (const trigger of triggers) {
      const ids = [
        trigger.getAttribute('aria-controls'),
        trigger.getAttribute('data-rv-popup-controls'),
      ]
        .filter(Boolean)
        .join(' ')
        .split(/\s+/);
      for (const id of ids) {
        const tree = trigger.getRootNode();
        const popup =
          ('getElementById' in tree
            ? (tree as Document | ShadowRoot).getElementById(id)
            : null) ?? surface.ownerDocument.getElementById(id);
        if (popup && owns(popup)) return true;
      }
    }
    return false;
  };
  return owns(root);
}
