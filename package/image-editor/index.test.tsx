import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { ImageEditorPanel } from '.';

it('honors localized labels and lets users dismiss an empty editor', () => {
  const host = document.createElement('div');
  const onApply = vi.fn();
  const onCancel = vi.fn();

  act(() =>
    render(
      <ImageEditorPanel
        source=""
        text={{ title: 'Editar imagen', cancel: 'Cerrar' }}
        onApply={onApply}
        onCancel={onCancel}
      />,
      host,
    ),
  );

  expect(host.querySelector('h2')?.textContent).toBe('Editar imagen');
  const buttons = [...host.querySelectorAll('button')];
  const dismiss = buttons.find((button) => button.textContent === 'Cerrar');
  const apply = buttons.find((button) => button.textContent === 'Apply');
  expect(apply?.disabled).toBe(true);
  dismiss?.click();
  expect(onCancel).toHaveBeenCalledOnce();
  expect(onApply).not.toHaveBeenCalled();
  act(() => render(null, host));
});
