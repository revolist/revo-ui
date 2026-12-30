import { useState } from 'preact/hooks';
import {
  previewDashboardReplacement,
  type DashboardCommand,
  type DashboardConfig,
  type DashboardDataBinding,
  type DashboardModelWidget,
  type DashboardRegistry,
} from '../model';
import type { InspectorProps } from './inspector';
import type { DashboardBuilderSource } from './types';

function initialSettings(
  type: string,
  widget: DashboardModelWidget,
  registry: DashboardRegistry,
) {
  if (type === widget.type) {
    return { config: widget.config, binding: widget.dataBinding };
  }
  const definition = registry.get(type);
  const migrated = definition?.migrateConfig?.(widget);
  return {
    config: migrated?.config ?? definition?.defaultConfig ?? {},
    binding:
      migrated?.dataBinding === undefined
        ? widget.dataBinding
        : (migrated.dataBinding ?? undefined),
  };
}

function bindingError(
  sources: readonly DashboardBuilderSource[] | undefined,
  binding: DashboardDataBinding | undefined,
) {
  if (!binding || !sources?.length) {
    return;
  }
  const source = sources.find((item) => item.id === binding.source);
  if (!source) {
    return 'Choose an available data source to continue.';
  }
  if (
    binding.dimensions?.some(
      (key) => !source.dimensions?.some(({ value }) => value === key),
    )
  ) {
    return 'Choose an available grouping to continue.';
  }
  if (
    binding.measures?.some(
      (key) => !source.measures?.some(({ value }) => value === key),
    )
  ) {
    return 'Choose an available measure to continue.';
  }
}

function sameSettings(a: DashboardModelWidget, b: DashboardModelWidget) {
  const keys = [
    a.type,
    a.config,
    a.dataBinding,
    a.dashboard,
    a.locked,
    a.noResize,
  ];
  const next = [
    b.type,
    b.config,
    b.dataBinding,
    b.dashboard,
    b.locked,
    b.noResize,
  ];
  return JSON.stringify(keys) === JSON.stringify(next);
}

function replacement(
  props: InspectorProps,
  command: Extract<DashboardCommand, { action: 'replace' }>,
) {
  const {
    context: { document },
    registry,
  } = props;
  try {
    const next = previewDashboardReplacement(document, registry, command);
    return next.widgets.find((item) => item.id === command.id);
  } catch {
    return undefined;
  }
}

function useDraft(props: InspectorProps) {
  const { registry, target, widget } = props;
  const [original] = useState(widget);
  const [type, setType] = useState(target.type);
  const [settings, setSettings] = useState(() =>
    initialSettings(target.type, widget, registry),
  );
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [sizeBase, setSizeBase] = useState(widget);
  const [resize, allowResize] = useState(false);
  return {
    original,
    type,
    ...settings,
    width: size?.width ?? widget.width,
    height: size?.height ?? widget.height,
    sizeBase,
    sizeEdited: size !== undefined,
    resize,
    allowResize,
    chooseType(next: string) {
      setType(next);
      allowResize(false);
      setSettings(initialSettings(next, original, registry));
    },
    setConfig(config: DashboardConfig) {
      setSettings((current) => ({ ...current, config }));
    },
    setBinding(binding: DashboardDataBinding | undefined) {
      setSettings((current) => ({ ...current, binding }));
    },
    setSize(width: number, height: number) {
      if (!size) {
        setSizeBase(widget);
      }
      const base = size ? sizeBase : widget;
      setSize(
        width === base.width && height === base.height
          ? undefined
          : { width, height },
      );
    },
  };
}

function validateDraft(
  props: InspectorProps,
  draft: ReturnType<typeof useDraft>,
) {
  const { registry, widget, widgets, dataSources } = props;
  const { original, type, config, binding, sizeBase, sizeEdited } = draft;
  const definition = registry.get(type);
  const invalidBinding =
    bindingError(dataSources, binding) ??
    widgets[type]?.validateBinding?.(binding);
  const invalidConfig =
    definition?.validateConfig && !definition.validateConfig(config);
  const staleSize =
    sizeEdited &&
    (widget.width !== sizeBase.width || widget.height !== sizeBase.height);
  const stale = staleSize || !sameSettings(widget, original);
  return {
    definition,
    invalidBinding,
    invalidConfig,
    sizeEdited,
    stale,
    valid: !stale && !invalidConfig && !invalidBinding,
  };
}

function inspectReplacement(
  props: InspectorProps,
  draft: ReturnType<typeof useDraft>,
  valid: boolean,
) {
  const { widget } = props;
  const { type, config, binding, original, resize } = draft;
  const replacing = type !== original.type;
  const incoming = {
    action: 'replace',
    id: widget.id,
    type,
    config,
    dataBinding: binding ?? null,
  } as const;
  const inPlace = replacing && valid ? replacement(props, incoming) : undefined;
  const withResize =
    replacing && valid && !inPlace
      ? replacement(props, { ...incoming, resize: true })
      : undefined;
  return {
    incoming,
    replacing,
    fits: !replacing || !!inPlace,
    canResize: !!withResize,
    proposed: inPlace ?? (resize ? withResize : undefined),
  };
}

export function useInspector(props: InspectorProps) {
  const { widget, apply, close } = props;
  const draft = useDraft(props);
  const { config, binding, width, height, resize } = draft;
  const validation = validateDraft(props, draft);
  const { valid, sizeEdited } = validation;
  const change = inspectReplacement(props, draft, valid);
  const { replacing, incoming, proposed } = change;
  const preview = replacing
    ? proposed
    : { ...widget, config, dataBinding: binding, width, height };
  const canSubmit = valid && !!preview && width >= 1 && height >= 1;

  function submit() {
    if (!canSubmit) {
      return;
    }
    const commands: DashboardCommand[] = [];
    if (replacing) {
      commands.push({ ...incoming, resize });
    } else {
      commands.push({
        action: 'configure',
        id: widget.id,
        config,
        dataBinding: binding ?? null,
      });
      if (sizeEdited) {
        commands.push({ action: 'resize', id: widget.id, width, height });
      }
    }
    if (apply(commands)) {
      close();
    }
  }

  return { ...draft, ...validation, ...change, preview, canSubmit, submit };
}
