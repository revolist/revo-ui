const isSelected = (option: Element) =>
  option.getAttribute('aria-selected') === 'true';

/**
 * Keeps one option of a list reachable by Tab. Options only mark the selected
 * one, so a list without an enabled selection would otherwise have none.
 */
export function keepTabStop(list: HTMLElement): () => void {
  let added: HTMLElement | undefined;

  const update = () => {
    const options = Array.from(
      list.querySelectorAll<HTMLElement>('[data-editor-value]:not(:disabled)'),
    );
    const hasOwn = options.some(
      (option) =>
        option.tabIndex === 0 && (option !== added || isSelected(option)),
    );
    const next = hasOwn ? undefined : options[0];
    // A rerender may have reset the same option, so check its tab index too.
    if (next === added && (!next || next.tabIndex === 0)) {
      return;
    }
    if (added && !isSelected(added)) {
      added.tabIndex = -1;
    }
    if (next) {
      next.tabIndex = 0;
    }
    added = next;
  };

  update();
  // Frameworks can mount or change options without rendering the list again.
  const observer = new MutationObserver(update);
  observer.observe(list, {
    subtree: true,
    childList: true,
    attributeFilter: ['aria-selected', 'disabled', 'tabindex'],
  });
  return () => observer.disconnect();
}
