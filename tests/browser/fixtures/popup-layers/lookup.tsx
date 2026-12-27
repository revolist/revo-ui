/** @jsxImportSource preact */
import { mountEditorPopup } from '../../../../package/core/editor-popup';
import { LookupField } from '../../../../package/dropdown/lookup-field';

export function mountLookup() {
  const values: (string | number | (string | number)[] | null)[] = [];
  const anchor = document.body.appendChild(document.createElement('button'));
  anchor.textContent = 'Open lookup';
  const outside = document.body.appendChild(document.createElement('button'));
  outside.textContent = 'Outside';
  outside.style.cssText = 'position:fixed;right:40px;bottom:40px';
  const items = [
    { value: 1, label: 'One' },
    { value: 2, label: 'Two' },
  ];
  mountEditorPopup(
    anchor,
    (close) => (
      <LookupField
        initial={[1]}
        context={null}
        options={{
          multiple: true,
          dataSource: {
            search: async () => ({ items }),
            resolve: async ({ ids }) =>
              items.filter((item) => ids.includes(item.value)),
          },
        }}
        apply={(value) => {
          values.push(value);
          outside.dataset.commits = JSON.stringify(values);
        }}
        cancel={close}
      />
    ),
    { label: 'Lookup' },
  );
}
