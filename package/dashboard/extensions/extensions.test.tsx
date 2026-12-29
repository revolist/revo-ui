import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import {
  createDashboard,
  createDashboardRegistry,
  type DashboardDocument,
} from '../model';
import { DashboardGeneration, DashboardTransfer } from './index';

const root = document.createElement('div');
document.body.append(root);
const registry = createDashboardRegistry([
  { type: 'table', title: 'Table', defaultSize: { width: 3, height: 2 } },
]);

function blank(id: string): DashboardDocument {
  return { schemaVersion: 1, id, revision: 1, settings: {}, widgets: [] };
}

function withWidget(id: string) {
  return createDashboard(blank(id), registry).dispatch({
    action: 'add',
    id: 'report',
    type: 'table',
  });
}

function button(label: string) {
  return [...root.querySelectorAll('button')].find(
    (item) => item.textContent === label,
  )!;
}

function prompt() {
  const field = root.querySelector('textarea')!;
  field.value = 'Show orders';
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

function choose(trigger: HTMLElement, label: string) {
  act(() => trigger.click());
  const option = [
    ...document.querySelectorAll<HTMLElement>('[role="option"]'),
  ].find((item) => item.textContent?.trim() === label);
  expect(option).toBeTruthy();
  act(() => option!.click());
}

afterEach(() => act(() => render(null, root)));

it('shows a validated dashboard proposal and applies it only after approval', async () => {
  const source = blank('source');
  const onApprove = vi.fn();
  const generate = vi.fn(async () => withWidget('proposal'));
  act(() =>
    render(
      <DashboardGeneration
        document={source}
        registry={registry}
        generate={generate}
        onApprove={onApprove}
      />,
      root,
    ),
  );
  act(prompt);
  await act(async () => button('Generate proposal').click());
  expect(onApprove).not.toHaveBeenCalled();
  await vi.waitFor(() =>
    expect(
      root.querySelector('[aria-label="Dashboard proposal"]'),
    ).toBeTruthy(),
  );
  await act(async () => button('Apply proposal').click());
  expect(onApprove).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      id: 'source',
      revision: 1,
      widgets: expect.any(Array),
    }),
    source,
  );
});

it('cancels the host generation request and ignores its eventual result', async () => {
  const source = blank('source');
  const onApprove = vi.fn();
  let resolve!: (document: DashboardDocument) => void;
  const response = new Promise<DashboardDocument>((done) => {
    resolve = done;
  });
  const generate = vi.fn((_request: { signal?: AbortSignal }) => response);
  act(() =>
    render(
      <DashboardGeneration
        document={source}
        registry={registry}
        generate={generate}
        onApprove={onApprove}
      />,
      root,
    ),
  );
  act(prompt);
  act(() => button('Generate proposal').click());
  act(() => button('Cancel generation').click());
  expect(generate.mock.calls[0][0].signal?.aborted).toBe(true);
  await act(async () => resolve(withWidget('proposal')));
  expect(root.querySelector('[aria-label="Dashboard proposal"]')).toBeNull();
  expect(onApprove).not.toHaveBeenCalled();
});

it('passes both revised contents and revisions to one transfer callback', async () => {
  const source = withWidget('source');
  const destination = { ...blank('target'), revision: 6 };
  const onTransfer = vi.fn();
  act(() =>
    render(
      <DashboardTransfer
        document={source}
        registry={registry}
        targets={[{ id: 'target', title: 'Target' }]}
        loadTarget={async () => destination}
        onTransfer={onTransfer}
      />,
      root,
    ),
  );
  const [widgets, targets] = [
    ...root.querySelectorAll<HTMLElement>('[role=combobox]'),
  ];
  choose(widgets, 'Table');
  choose(targets, 'Target');
  await act(async () => button('Transfer widget').click());
  await vi.waitFor(() => expect(onTransfer).toHaveBeenCalledTimes(1));
  expect(onTransfer).toHaveBeenCalledExactlyOnceWith({
    expected: { source: 1, target: 6 },
    source: expect.objectContaining({ id: 'source', widgets: [] }),
    target: expect.objectContaining({
      id: 'target',
      widgets: [expect.objectContaining({ id: 'report' })],
    }),
  });
});

it('disables proposal approval when the document changes', async () => {
  const source = blank('source');
  const onApprove = vi.fn();
  const generate = async () => withWidget('proposal');
  const show = (current: DashboardDocument) =>
    render(
      <DashboardGeneration
        document={current}
        registry={registry}
        generate={generate}
        onApprove={onApprove}
      />,
      root,
    );
  act(() => show(source));
  act(prompt);
  await act(async () => button('Generate proposal').click());
  await vi.waitFor(() => expect(button('Apply proposal')).toBeTruthy());
  act(() => show({ ...source, settings: { columns: 8 } }));
  expect(button('Apply proposal').disabled).toBe(true);
  expect(onApprove).not.toHaveBeenCalled();
});
