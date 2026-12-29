import { h } from 'preact';
import { useState, useRef } from 'preact/hooks';
import { ButtonControl as Button, Input } from '@revolist/ui/native-control';
import { Button as StyledButton, Dialog } from '@revolist/ui/preact';
import type { DashboardWidget } from '@revolist/ui/native';
import { parseLayout } from './board';
import type { useBoard } from '../dashboard-example';
import { Icon } from './icons';
import { createWidget, defaultLayout, type Kind } from './data';

function template(items: [Kind, number, number, number][]) {
  return items.map(([kind, x, y, width]) => ({
    ...createWidget(kind, kind),
    x,
    y,
    width,
  }));
}
const layouts = [
  { name: 'Sales overview', items: defaultLayout() },
  {
    name: 'Revenue analysis',
    items: template([
      ['trend', 0, 0, 8],
      ['revenue', 8, 0, 4],
      ['profit', 8, 2, 4],
      ['products', 0, 4, 8],
      ['channels', 8, 4, 4],
    ]),
  },
  {
    name: 'Order activity',
    items: template([
      ['orders', 0, 0, 4],
      ['average', 4, 0, 4],
      ['margin', 8, 0, 4],
      ['volume', 0, 2, 12],
      ['regions', 0, 6, 4],
      ['products', 4, 6, 8],
    ]),
  },
];
function download(widgets: DashboardWidget[]) {
  const content = JSON.stringify(widgets, null, 2);
  const url = URL.createObjectURL(
    new Blob([content], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sales-layout.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function LayoutChoices({
  apply,
}: {
  apply: (next: DashboardWidget[]) => void;
}) {
  return (
    <>
      <p>Choose a starting layout. Undo returns to your current dashboard.</p>
      <div>
        {layouts.map(({ name, items }) => (
          <Button unstyled key={name} onClick={() => apply(items)}>
            <span aria-hidden="true">
              {items.map((w) => (
                <i
                  key={w.id}
                  style={{
                    gridColumn: w.x + 1 + ' / span ' + w.width,
                    gridRow: w.y + 1 + ' / span ' + w.height,
                  }}
                />
              ))}
            </span>
            {name}
          </Button>
        ))}
      </div>
    </>
  );
}

function useLayoutFiles(board: ReturnType<typeof useBoard>) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const close = () => {
    setOpen(false);
    setError(false);
  };
  function apply(next: DashboardWidget[]) {
    board.change(next, 'Layout applied');
    close();
  }
  async function restore(input: HTMLInputElement) {
    const selected = input.files?.[0];
    input.value = '';
    if (!selected) {
      return;
    }
    try {
      const text = await selected.text();
      if (input.isConnected) {
        apply(parseLayout(text));
      }
    } catch {
      setError(true);
    }
  }
  return { open, setOpen, file, close, apply, restore, error };
}
export function LayoutFiles({ board }: { board: ReturnType<typeof useBoard> }) {
  const { open, setOpen, file, close, apply, restore, error } =
    useLayoutFiles(board);
  return (
    <>
      <StyledButton
        variant="ghost"
        size="compact"
        onClick={() => setOpen(true)}
      >
        <Icon name="edit" />
        Layouts
      </StyledButton>
      <Dialog
        open={open}
        onClose={close}
        title="Dashboard layouts"
        closeLabel="Close"
        preset={{ className: 'sales-dialog' }}
      >
        <div class="sales-layouts">
          <LayoutChoices apply={apply} />
          <p>
            Transfer widget positions, fixed sizes and locks as JSON. Report
            data stays here.
          </p>
          <Button
            unstyled
            class="sales-action with-label"
            onClick={() => download(board.widgets)}
          >
            Export layout
          </Button>
          <Button
            unstyled
            class="sales-action with-label"
            onClick={() => file.current?.click()}
          >
            Import layout
          </Button>
          <Input
            hidden
            ref={file}
            type="file"
            accept=".json,application/json"
            aria-label="Layout file"
            onChange={(event) => restore(event.currentTarget)}
          />
          {error && (
            <p role="alert">
              Couldn’t load this layout. Choose a valid sales dashboard JSON
              file.
            </p>
          )}
        </div>
      </Dialog>
    </>
  );
}
