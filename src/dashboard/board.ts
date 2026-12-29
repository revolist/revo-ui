import { useState } from 'preact/hooks';
import {
  isDashboardLayout,
  type DashboardGapFill,
  type DashboardWidget,
} from '@revolist/ui/native';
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
      pinnedAxis: w.pinnedAxis,
      sizeToContent: w.sizeToContent,
    };
    if (!isDashboardLayout([item])) {
      throw new Error('Invalid size');
    }
    return item as DashboardWidget;
  });
}

interface Snapshot {
  widgets: DashboardWidget[];
  floating: boolean;
  gapFill: DashboardGapFill;
  fixedBefore?: string[];
}

function initial(sample: readonly DashboardWidget[]): Snapshot {
  return { widgets: [...sample], floating: false, gapFill: 'off' };
}

function sameLayout(a: Snapshot, b: Snapshot) {
  if (
    a.floating !== b.floating ||
    a.gapFill !== b.gapFill ||
    a.widgets.length !== b.widgets.length
  ) {
    return false;
  }
  return a.widgets.every((item, i) => {
    const other = b.widgets[i];
    const keys = new Set([
      ...Object.keys(item),
      ...Object.keys(other),
    ] as (keyof DashboardWidget)[]);
    return [...keys].every((key) => item[key] === other[key]);
  });
}

function restoreStretch(current: Snapshot, widgets: DashboardWidget[]) {
  const previous = new Map(current.widgets.map((item) => [item.id, item]));
  return widgets.map((item) => {
    const before = previous.get(item.id);
    if (before?.pinnedAxis && before.gapFill !== item.gapFill) {
      return { ...item, pinnedAxis: undefined };
    }
    return item;
  });
}

export function useHistory(
  sample: readonly DashboardWidget[],
  beforeSave: (next: DashboardWidget[], placed?: string) => void,
) {
  const [current, setCurrent] = useState(() => initial(sample));
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [message, setMessage] = useState('');
  function apply(next: Snapshot, text: string, placed?: string) {
    beforeSave(next.widgets, placed);
    setCurrent(next);
    setMessage(text);
  }
  function update(patch: Partial<Snapshot>, text: string, placed?: string) {
    const next = { ...current, ...patch };
    if (sameLayout(current, next)) {
      return;
    }
    setPast([...past.slice(-39), current]);
    setFuture([]);
    apply(next, text, placed);
  }
  function undo() {
    if (!past.length) {
      return;
    }
    setPast(past.slice(0, -1));
    setFuture([...future, current]);
    apply(past.at(-1)!, 'Layout change undone');
  }
  function redo() {
    if (!future.length) {
      return;
    }
    setFuture(future.slice(0, -1));
    setPast([...past, current]);
    apply(future.at(-1)!, 'Layout change restored');
  }
  function change(widgets: DashboardWidget[], text: string, placed?: string) {
    const next = restoreStretch(current, widgets);
    update({ widgets: next }, text, placed);
  }
  return {
    ...current,
    change,
    update,
    reset: () =>
      update(
        { ...initial(sample), fixedBefore: undefined },
        'Initial layout restored',
      ),
    message,
    undo,
    redo,
    undoCount: past.length,
    redoCount: future.length,
  };
}
