// @vitest-environment happy-dom
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { EditorList } from '../editor-layout/index';
import { Tree, type TreeNode, type VirtualScroll } from '../tree/index';
import {
  VIRTUAL_MIN_ROWS,
  revealTop,
  spacerHeight,
  virtualScrollSettings,
  visibleSpans,
  windowSpan,
} from './virtual-geometry';

afterEach(() => render(null, document.body));

const geometry = { rowHeight: 30, gap: 2, offset: 4 };
const band = (top: number, height = 300) => ({ top, height });

describe('windowSpan', () => {
  it('renders the visible window with overscan', () => {
    expect(windowSpan(5000, geometry, band(3004))).toEqual({
      start: 94,
      end: 116,
    });
  });

  it('stays within the list when it is scrolled away', () => {
    // Below the fold: the band ends above the list.
    expect(windowSpan(5000, geometry, band(-2000))).toEqual({
      start: 0,
      end: 7,
    });
    // Scrolled past the end.
    expect(windowSpan(5000, geometry, band(999999))).toEqual({
      start: 4993,
      end: 5000,
    });
    expect(windowSpan(5000, geometry, band(100, 0))).toEqual({
      start: 0,
      end: 10,
    });
  });

  it('renders the first rows before anything can be measured', () => {
    expect(windowSpan(5000, undefined, undefined)).toEqual({
      start: 0,
      end: 30,
    });
    expect(windowSpan(0, geometry, band(0))).toEqual({ start: 0, end: 0 });
  });
});

describe('virtualScrollSettings', () => {
  it('windows from 100 rows by default and can be turned off or tuned', () => {
    expect(virtualScrollSettings(undefined)).toEqual({
      minRows: 100,
      overscan: 6,
    });
    expect(virtualScrollSettings(true)).toEqual({ minRows: 100, overscan: 6 });
    expect(virtualScrollSettings(false)).toBeUndefined();
    expect(virtualScrollSettings(JSON.parse('null'))).toEqual({
      minRows: 100,
      overscan: 6,
    });
    expect(virtualScrollSettings({ minRows: 20, overscan: 2 })).toEqual({
      minRows: 20,
      overscan: 2,
    });
    expect(virtualScrollSettings({ minRows: 0, overscan: -3 })).toEqual({
      minRows: 1,
      overscan: 0,
    });
  });

  it('uses whole row counts and falls back for nonfinite options', () => {
    expect(virtualScrollSettings({ minRows: 20.8, overscan: 2.5 })).toEqual({
      minRows: 20,
      overscan: 2,
    });
    expect(virtualScrollSettings({ minRows: NaN, overscan: Infinity })).toEqual(
      {
        minRows: 100,
        overscan: 6,
      },
    );
  });

  it('renders as many extra rows beyond the view as asked', () => {
    expect(windowSpan(5000, geometry, band(3004), 0)).toEqual({
      start: 100,
      end: 110,
    });
  });
});

describe('visibleSpans', () => {
  const window = { start: 94, end: 116 };

  it('keeps an active row outside the window rendered on its own', () => {
    expect(visibleSpans(5000, window, 4999)).toEqual([
      window,
      { start: 4999, end: 5000 },
    ]);
    expect(visibleSpans(5000, window, 3)).toEqual([
      { start: 3, end: 4 },
      window,
    ]);
  });

  it('adds nothing without an active row or when it is in the window', () => {
    expect(visibleSpans(5000, window, -1)).toEqual([window]);
    expect(visibleSpans(5000, window, 100)).toEqual([window]);
  });
});

describe('spacers and reveal', () => {
  it('leaves the gap after a spacer to the list', () => {
    expect(spacerHeight(10, geometry)).toBe(298);
    expect(spacerHeight(0, geometry)).toBe(0);
  });

  it('scrolls a row above or below the band just into view', () => {
    expect(revealTop(50, geometry, band(3004))).toBe(1504);
    expect(revealTop(200, geometry, band(0))).toBe(6004 + 28 - 300);
    expect(revealTop(101, geometry, band(3004))).toBeUndefined();
  });
});

const ITEMS = Array.from({ length: 5000 }, (_, index) => ({
  value: String(index),
  label: `Item ${String(index).padStart(4, '0')}`,
}));
ITEMS[3210] = { value: '3210', label: 'Zebra' };

function LongList(props: {
  items?: typeof ITEMS;
  virtualScroll?: VirtualScroll;
}) {
  const [value, setValue] = useState<string>();
  return (
    <EditorList
      label="Items"
      value={value}
      onSelect={setValue}
      options={props.items ?? ITEMS}
      virtualScroll={props.virtualScroll}
    />
  );
}

const list = () => document.querySelector<HTMLElement>('[role="listbox"]')!;
const rendered = () => list().querySelectorAll('[role="option"]');
const active = () =>
  list().querySelector<HTMLElement>(
    `[id="${list().getAttribute('aria-activedescendant')}"]`,
  )!;
const press = (key: string) =>
  act(() => {
    list().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
const position = (row: HTMLElement) => [
  row.textContent,
  row.getAttribute('aria-posinset'),
  row.getAttribute('aria-setsize'),
];

describe('a very long list', () => {
  it('renders a window of rows, not all of them', () => {
    render(<LongList />, document.body);
    expect(ITEMS.length).toBeGreaterThan(VIRTUAL_MIN_ROWS);
    expect(rendered().length).toBeLessThan(50);
    expect(position(active())).toEqual(['Item 0000', '1', '5000']);
  });

  it('moves to the last row with End and announces its position', () => {
    render(<LongList />, document.body);
    list().focus();
    press('End');
    expect(position(active())).toEqual(['Item 4999', '5000', '5000']);
    expect(active().getAttribute('aria-selected')).toBe('true');
    expect(rendered().length).toBeLessThan(50);
  });

  it('pages down past the rendered rows', () => {
    render(<LongList />, document.body);
    list().focus();
    for (let page = 0; page < 5; page += 1) {
      press('PageDown');
    }
    expect(position(active())).toEqual(['Item 0050', '51', '5000']);
  });

  it('finds an unrendered row by type-ahead from row data', () => {
    render(<LongList />, document.body);
    list().focus();
    expect(list().textContent).not.toContain('Zebra');
    press('z');
    expect(position(active())).toEqual(['Zebra', '3211', '5000']);
  });
});

describe('the virtualScroll option', () => {
  it('renders every row when it is false', () => {
    render(<LongList virtualScroll={false} />, document.body);
    expect(rendered().length).toBe(5000);
  });

  it('moves where windowing starts', () => {
    render(<LongList virtualScroll={{ minRows: 6000 }} />, document.body);
    expect(rendered().length).toBe(5000);
    render(null, document.body);
    render(
      <LongList items={ITEMS.slice(0, 60)} virtualScroll={{ minRows: 50 }} />,
      document.body,
    );
    expect(rendered().length).toBeLessThan(60);
  });

  it('reaches Tree too', () => {
    const nodes = Array.from({ length: 300 }, (_, index) => ({
      id: String(index),
      label: `Node ${index}`,
    }));
    render(
      <Tree label="Nodes" nodes={nodes} virtualScroll={false} />,
      document.body,
    );
    expect(document.querySelectorAll('[role="treeitem"]').length).toBe(300);
  });
});

describe('a very long tree', () => {
  const nodes: TreeNode[] = Array.from({ length: 300 }, (_, index) => ({
    id: `folder-${index}`,
    label: `Folder ${index}`,
    children: [
      { id: `a-${index}`, label: `First ${index}` },
      { id: `b-${index}`, label: `Second ${index}` },
    ],
  }));

  it('announces level, position and set size of each rendered row', () => {
    render(
      <Tree
        label="Folders"
        nodes={nodes}
        defaultExpanded={nodes.map((node) => node.id)}
      />,
      document.body,
    );
    const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
    const rows = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')];
    expect(rows.length).toBeLessThan(50);
    expect(
      rows
        .slice(0, 4)
        .map((row) => [
          row.textContent,
          row.getAttribute('aria-level'),
          row.getAttribute('aria-posinset'),
          row.getAttribute('aria-setsize'),
        ]),
    ).toEqual([
      ['Folder 0', '1', '1', '300'],
      ['First 0', '2', '1', '2'],
      ['Second 0', '2', '2', '2'],
      ['Folder 1', '1', '2', '300'],
    ]);
    tree.focus();
    act(() => {
      tree.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
      );
    });
    const last = tree.querySelector<HTMLElement>(
      `[id="${tree.getAttribute('aria-activedescendant')}"]`,
    )!;
    expect([
      last.textContent,
      last.getAttribute('aria-posinset'),
      last.getAttribute('aria-setsize'),
    ]).toEqual(['Second 299', '2', '2']);
  });
});
