export type UiPattern =
  | 'combobox'
  | 'dialog'
  | 'listbox'
  | 'menu'
  | 'slider'
  | 'tablist'
  | 'toolbar'
  | 'tree';

function reference(element: Element, id: string): Element | null {
  const root = element.getRootNode();
  if ('getElementById' in root) {
    const local = (root as Document | ShadowRoot).getElementById(id);
    if (local) {
      return local;
    }
  }
  return element.ownerDocument.getElementById(id);
}

const ownedRoles: Partial<Record<UiPattern, string>> = {
  listbox: '[role="option"]',
  menu: '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
  tablist: '[role="tab"]',
  tree: '[role="treeitem"]',
};

function hasName(element: HTMLElement): boolean {
  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy?.trim()) {
    return labelledBy
      .trim()
      .split(/\s+/)
      .some((id) => reference(element, id)?.textContent?.trim());
  }
  if (element.getAttribute('aria-label')?.trim()) {
    return true;
  }
  return Array.from((element as HTMLInputElement).labels ?? []).some((label) =>
    label.textContent?.trim(),
  );
}

function checkCombobox(element: HTMLElement, failures: string[]) {
  const expanded = element.getAttribute('aria-expanded');
  if (expanded !== 'true' && expanded !== 'false') {
    failures.push('Expected aria-expanded.');
  }
  if (expanded !== 'true') {
    return;
  }
  const controls = element.getAttribute('aria-controls');
  if (!controls || !reference(element, controls)) {
    failures.push('Expected aria-controls to resolve to the open popup.');
  }
}

/** Checks DOM contracts for an open or populated fixture. Returns failures for the caller's test runner. */
export function checkPattern(
  element: HTMLElement,
  pattern: UiPattern,
): string[] {
  const failures: string[] = [];
  if (
    element.getAttribute('role') !== pattern &&
    element.localName !== pattern
  ) {
    failures.push(`Expected role "${pattern}".`);
  }
  if (pattern !== 'menu' && !hasName(element)) {
    failures.push('Expected an accessible name.');
  }
  const itemSelector = ownedRoles[pattern];
  if (itemSelector && !element.querySelector(itemSelector)) {
    failures.push(`Expected at least one item matching ${itemSelector}.`);
  }
  if (pattern === 'combobox') {
    checkCombobox(element, failures);
  }
  if (
    pattern === 'slider' &&
    !element.matches('input[type="range"], [aria-valuenow]')
  ) {
    failures.push('Expected aria-valuenow.');
  }
  const active = element.getAttribute('aria-activedescendant');
  if (active && !reference(element, active)) {
    failures.push('Expected aria-activedescendant to resolve.');
  }
  return failures;
}
