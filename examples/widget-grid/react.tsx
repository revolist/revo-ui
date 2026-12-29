/** @jsxImportSource react */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createWidgetGrid, type WidgetGridBindings } from '@revolist/ui/native';
import '@revolist/ui/styles.css';

type Report = { title: string };
export function ReportGrid({
  children,
}: {
  children: (item: Report, handles: WidgetGridBindings) => ReactNode;
}) {
  const host = useRef<HTMLElement>(null);
  const [grid] = useState(() => createWidgetGrid<Report>((item) => item.title));
  const [layout, setLayout] = useState([
    { title: 'Income' },
    { title: 'Orders' },
  ]);
  useLayoutEffect(
    () =>
      grid.attach(host.current!, {
        layout,
        options: { columns: 8 },
        onLayoutChange: setLayout,
      }),
    [grid, layout],
  );
  return (
    <section ref={host}>
      {layout.map((item) => {
        const handles = grid.bindings(item);
        return (
          <article key={item.title} {...handles.root}>
            {children(item, handles)}
          </article>
        );
      })}
    </section>
  );
}
export function Reports() {
  return (
    <ReportGrid>
      {(item, { move, resize }) => (
        <>
          <button {...move}>{item.title}</button>
          <input aria-label="Note" />
          <button {...resize}>Resize</button>
        </>
      )}
    </ReportGrid>
  );
}
