import { bindHostColorScheme } from '@revolist/ui/core/color-scheme';
import { createDropdownControl } from '@revolist/ui/dropdown/control';
import '@revolist/ui/styles.css';
import '@revolist/ui/dropdown/editor-dropdown.style.scss';

const workspace = document.querySelector<HTMLElement>('#workspace')!;
const grid = document.querySelector<HTMLElement>('#grid')!;
const dispose = bindHostColorScheme(workspace, '[data-theme="dark"]');

function addDropdown(host: HTMLElement, label: string) {
  const control = createDropdownControl(document, {
    source: [{ value: 'a', label: 'Alpha' }],
    value: 'a',
    config: { ariaLabel: label },
    portalTarget: document.body,
  });
  host.append(control.element);
  return control;
}

const controls = [
  addDropdown(workspace, 'Workspace options'),
  addDropdown(grid, 'Grid options'),
];
window.addEventListener(
  'pagehide',
  () => {
    for (const control of controls) control.destroy();
    dispose();
  },
  { once: true },
);
