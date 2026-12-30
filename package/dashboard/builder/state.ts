import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
import type { DashboardCommand, DashboardModelWidget } from '../model';
import type { InspectorTarget } from './inspector';
import type {
  DashboardBuilderContext,
  DashboardBuilderMode,
  DashboardBuilderProps,
} from './types';

export function sectionTabId(panel: string, id?: string) {
  return panel + (id ? '-section-' + id : '-overview');
}

function useDocument(dashboard: DashboardBuilderProps['dashboard']) {
  const [, setSnapshot] = useState(() => dashboard.getSnapshot());
  useLayoutEffect(() => {
    setSnapshot(dashboard.getSnapshot());
    return dashboard.subscribe(() => setSnapshot(dashboard.getSnapshot()));
  }, [dashboard]);
  return dashboard.getSnapshot();
}

function returnFocus(target: Element | null, root: HTMLElement | null) {
  const scope = root?.ownerDocument.defaultView;
  if (target instanceof HTMLElement && target.isConnected) {
    target.focus({ preventScroll: true });
    if (target === root?.ownerDocument.activeElement) {
      return;
    }
  }
  scope?.requestAnimationFrame(() =>
    root?.querySelector<HTMLElement>('button')?.focus(),
  );
}

function useCommands(dashboard: DashboardBuilderProps['dashboard']) {
  const [error, setError] = useState('');
  const run = useCallback((fn: () => void) => {
    try {
      fn();
      setError('');
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      return false;
    }
  }, []);
  const apply = useCallback(
    (commands: readonly DashboardCommand[]) =>
      run(() => {
        dashboard.transaction(commands);
      }),
    [dashboard, run],
  );
  return { error, run, apply };
}

function useWidgetDialogs(
  host: import('preact').RefObject<HTMLElement>,
  layout: readonly DashboardModelWidget[],
) {
  const opener = useRef<Element | null>(null);
  const [target, setTarget] = useState<InspectorTarget>();
  const [expandedId, expand] = useState<string>();
  const inspected = target && layout.find((item) => item.id === target.id);
  const expanded = layout.find((item) => item.id === expandedId);
  function closeInspector() {
    setTarget(undefined);
    returnFocus(opener.current, host.current);
  }
  function inspect(next: InspectorTarget) {
    const active = host.current?.ownerDocument.activeElement;
    opener.current =
      active
        ?.closest('[data-rv-dashboard-card]')
        ?.querySelector('[data-rv-card-actions]') ??
      active ??
      null;
    setTarget(next);
  }
  return {
    editor: inspected && target ? { target, widget: inspected } : undefined,
    expanded,
    expand,
    closeExpanded: () => expand(undefined),
    closeInspector,
    inspect,
    clear: () => setTarget(undefined),
  };
}

export function useBuilder(props: DashboardBuilderProps) {
  const { dashboard, mode: controlledMode, onModeChange } = props;
  const document = useDocument(dashboard);
  const host = useRef<HTMLElement>(null);
  const [internalMode, setInternalMode] =
    useState<DashboardBuilderMode>('view');
  const mode = controlledMode ?? internalMode;
  const context: DashboardBuilderContext = { document, dashboard, mode, host };
  const [sectionId, setSectionId] = useState<string>();
  const section = document.sections?.find((item) => item.id === sectionId);
  const [selection, setSelection] = useState<string[]>([]);
  const [palette, setPalette] = useState(false);
  const [message, announce] = useState('');
  const layout = useMemo(
    () => document.widgets.filter((item) => item.sectionId === section?.id),
    [document.widgets, section?.id],
  );
  const dialogs = useWidgetDialogs(host, layout);
  const commands = useCommands(dashboard);
  useLayoutEffect(() => {
    selectSection();
    dialogs.closeExpanded();
  }, [dashboard, document.id]);

  function selectSection(id?: string) {
    setSectionId(id);
    dialogs.clear();
    setSelection([]);
  }
  function setMode(next: DashboardBuilderMode) {
    setInternalMode(next);
    onModeChange?.(next);
    if (next !== 'edit') {
      setPalette(false);
      dialogs.clear();
      setSelection([]);
    }
  }
  function selectWidget(id: string) {
    setSelection((selected) =>
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
    );
  }
  return {
    context,
    section,
    layout,
    ...commands,
    ...dialogs,
    message,
    announce,
    setMode,
    selected: selection.filter((id) => layout.some((item) => item.id === id)),
    palette,
    togglePalette: () => setPalette((open) => !open),
    selectSection,
    selectWidget,
  };
}
