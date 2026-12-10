/** Element ancestry including shadow hosts, nearest first. */
export function composedAncestors(element?: Element | null): Element[] {
  const result: Element[] = [];
  for (let current = element; current; ) {
    result.push(current);
    const root = current.getRootNode();
    current =
      current.parentElement ??
      (root.nodeType === 11 && 'host' in root
        ? (root as ShadowRoot).host
        : null);
  }
  return result;
}
