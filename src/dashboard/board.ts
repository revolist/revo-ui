import { useState } from 'preact/hooks';
import { isDashboardLayout, type DashboardWidget } from '@revolist/ui/native';
import { createWidget, defaultLayout, kindOf, kinds } from './data';
const storage = 'revo-ui:sales-layout:1';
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
    };
    if (!isDashboardLayout([item])) {
      throw new Error('Invalid size');
    }
    return item as DashboardWidget;
  });
}
function load() {
  try {
    const saved = localStorage.getItem(storage);
    if (saved) {
      return parseLayout(saved);
    }
  } catch {
    /* Storage is optional in embedded previews. */
  }
  return defaultLayout();
}

export function useHistory(beforeSave: (next: DashboardWidget[]) => void) {
  const [widgets, setWidgets] = useState(load);
  const [past, setPast] = useState<DashboardWidget[][]>([]);
  const [future, setFuture] = useState<DashboardWidget[][]>([]);
  const [message, setMessage] = useState('');
  function save(next: DashboardWidget[], text: string) {
    beforeSave(next);
    setWidgets(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      text += ' Storage unavailable. Changes last until reload.';
    }
    setMessage(text);
  }
  function change(next: DashboardWidget[], message: string) {
    setPast([...past.slice(-39), widgets]);
    setFuture([]);
    save(next, message);
  }
  function undo() {
    if (!past.length) {
      return;
    }
    setPast(past.slice(0, -1));
    setFuture([...future, widgets]);
    save(past.at(-1)!, 'Layout change undone');
  }
  function redo() {
    if (!future.length) {
      return;
    }
    setFuture(future.slice(0, -1));
    setPast([...past, widgets]);
    save(future.at(-1)!, 'Layout change restored');
  }
  return {
    widgets,
    change,
    message,
    undo,
    redo,
    undoCount: past.length,
    redoCount: future.length,
  };
}
