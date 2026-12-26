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

function referenceIds(element: Element, attribute: string): string[] {
  const ids = element.getAttribute(attribute)?.trim();
  return ids ? ids.split(/\s+/) : [];
}

function references(element: Element, attribute: string): Element[] {
  return referenceIds(element, attribute).flatMap(
    (id) => reference(element, id) ?? [],
  );
}

function hasRole(element: Element, role: string): boolean {
  const explicit = element.getAttribute('role');
  if (explicit) {
    return explicit === role;
  }
  if (role === 'slider') {
    return element.matches('input[type="range"]');
  }
  return role === 'dialog' && element.localName === 'dialog';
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
  const popupRole = element.getAttribute('aria-haspopup') ?? 'listbox';
  const supported = ['listbox', 'tree', 'grid', 'dialog'].includes(popupRole);
  const controls = referenceIds(element, 'aria-controls').map((id) =>
    reference(element, id),
  );
  const valid =
    controls.every((popup) => popup !== null) &&
    controls.some((popup) => hasRole(popup, popupRole));
  if (!supported || !valid) {
    failures.push(
      `Expected aria-controls to resolve to the open popup with role "${popupRole}".`,
    );
  }
}

function ownsActiveDescendant(owner: Element, target: Element): boolean {
  if (owner === target) {
    return false;
  }
  return (
    owner.contains(target) ||
    references(owner, 'aria-owns').some((item) => item.contains(target))
  );
}

function checkActiveDescendant(
  element: HTMLElement,
  pattern: UiPattern,
  failures: string[],
) {
  const active = element.getAttribute('aria-activedescendant');
  if (!active) {
    return;
  }
  const target = reference(element, active);
  if (!target) {
    failures.push('Expected aria-activedescendant to resolve.');
    return;
  }
  if (ownsActiveDescendant(element, target)) {
    return;
  }
  if (pattern === 'combobox') {
    const popups = references(element, 'aria-controls');
    const popupRole = element.getAttribute('aria-haspopup') ?? 'listbox';
    const ownsTarget = popups.some(
      (popup) =>
        hasRole(popup, popupRole) && ownsActiveDescendant(popup, target),
    );
    if (popupRole !== 'dialog' && ownsTarget) {
      return;
    }
  }
  failures.push('Expected aria-activedescendant to name an owned element.');
}

/** Checks DOM contracts for an open or populated fixture. Returns failures for the caller's test runner. */
export function checkPattern(
  element: HTMLElement,
  pattern: UiPattern,
): string[] {
  const failures: string[] = [];
  if (!hasRole(element, pattern)) {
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
  checkActiveDescendant(element, pattern, failures);
  return failures;
}
