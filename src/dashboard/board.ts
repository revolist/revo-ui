import { useState } from 'preact/hooks';
import { isDashboardLayout, type DashboardWidget } from '@revolist/ui/native';
import { createWidget, kindOf, kinds } from './data';

export function parseLayout(text: string) {
  const saved: unknown = JSON.parse(text);
  if (!isDashboardLayout(saved)) {
    throw new Error('Invalid positions');
  }
  return saved.map((w) => {
    const kind = kindOf(w);
    if (!kinds.includes(kind) || w.y > 10000) {
      throw new Error('Unknown widget or row');
    }
    const base = createWidget(kind, w.id);
    const item = {
      ...base,
      x: w.x,
      y: w.y,
      width: w.width,
      height: w.height,
      locked: w.locked,
      noResize: w.noResize,
      gapFill: w.gapFill,
      sizeToContent: w.sizeToContent,
    };
    if (!isDashboardLayout([item])) {
      throw new Error('Invalid size');
    }
    return item as DashboardWidget;
  });
}

export function useHistory(
  sample: readonly DashboardWidget[],
  beforeSave: (next: DashboardWidget[], placed?: string) => void,
) {
  const [widgets, setWidgets] = useState(() => [...sample]);
  const [past, setPast] = useState<DashboardWidget[][]>([]);
  const [future, setFuture] = useState<DashboardWidget[][]>([]);
  const [message, setMessage] = useState('');
  function apply(next: DashboardWidget[], text: string, placed?: string) {
    beforeSave(next, placed);
    setWidgets(next);
    setMessage(text);
  }
  function change(next: DashboardWidget[], message: string, placed?: string) {
    setPast([...past.slice(-39), widgets]);
    setFuture([]);
    apply(next, message, placed);
  }
  function undo() {
    if (!past.length) {
      return;
    }
    setPast(past.slice(0, -1));
    setFuture([...future, widgets]);
    apply(past.at(-1)!, 'Layout change undone');
  }
  function redo() {
    if (!future.length) {
      return;
    }
    setFuture(future.slice(0, -1));
    setPast([...past, widgets]);
    apply(future.at(-1)!, 'Layout change restored');
  }
  return {
    widgets,
    change,
    reset: () => change([...sample], 'Initial layout restored'),
    message,
    undo,
    redo,
    undoCount: past.length,
    redoCount: future.length,
  };
}
