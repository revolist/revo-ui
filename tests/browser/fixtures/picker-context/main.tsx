import { h, render } from 'preact';
import { DatePicker } from '@revolist/ui/preact';
import '@revolist/ui/styles.scss';
render(
  <dialog open>
    <section
      dir="rtl"
      data-theme="dark"
      style={{ '--calendar-scope-color': 'rgb(1, 2, 3)' }}
    >
      <DatePicker label="Date" openLabel="Open date" />
    </section>
  </dialog>,
  document.getElementById('app')!,
);

const fieldset = document.createElement('fieldset');
render(
  <DatePicker label="Visit" openLabel="Open visit" defaultValue="2026-10-12" />,
  fieldset,
);
document.body.append(fieldset);
const disable = document.createElement('button');
disable.textContent = 'Disable fieldset';
disable.onclick = () => {
  fieldset.disabled = true;
};
document.body.append(disable);
const shadowHost = document.createElement('div');
document.querySelector('dialog')!.append(shadowHost);
const shadow = shadowHost.attachShadow({ mode: 'open' });
const scope = document.createElement('section');
scope.dir = 'rtl';
scope.style.setProperty('--calendar-scope-color', 'rgb(4, 5, 6)');
shadow.append(scope);
render(<DatePicker label="Shadow date" openLabel="Open shadow date" />, scope);
const modal = document.createElement('dialog');
modal.id = 'picker-shadow-modal';
const pickerHost = document.createElement('div');
const pickerShadow = pickerHost.attachShadow({ mode: 'open' });
render(
  <DatePicker
    label="Shadow visit"
    openLabel="Open shadow visit"
    defaultValue="2026-10-12"
  />,
  pickerShadow,
);
modal.append(pickerHost);
document.body.append(modal);
