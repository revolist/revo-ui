import type { ComponentChildren, RefObject } from 'preact';
import type {
  createDashboard,
  DashboardConfig,
  DashboardDataBinding,
  DashboardDocument,
  DashboardModelWidget,
  DashboardRegistry,
} from '../model';

export type DashboardBuilderMode = 'view' | 'edit' | 'presentation';

export interface DashboardBuilderContext {
  document: DashboardDocument;
  dashboard: ReturnType<typeof createDashboard>;
  mode: DashboardBuilderMode;
  host: RefObject<HTMLElement>;
}

export interface DashboardWidgetViewContext {
  widget: DashboardModelWidget;
  document: DashboardDocument;
  preview: boolean;
}

export type DashboardBuilderField =
  | { key: string; label: string; kind: 'text' | 'number' | 'checkbox' }
  | {
      key: string;
      label: string;
      kind: 'select';
      choices: readonly DashboardBuilderChoice[];
    };

export interface DashboardBuilderChoice {
  value: string;
  label: string;
}

export interface DashboardBuilderSource {
  id: string;
  title: string;
  dimensions?: readonly DashboardBuilderChoice[];
  measures?: readonly DashboardBuilderChoice[];
  filters?: readonly {
    field: string;
    label: string;
    choices: readonly DashboardBuilderChoice[];
  }[];
}

export interface DashboardWidgetSettingsContext {
  config: DashboardConfig;
  binding?: DashboardDataBinding;
  setConfig(config: DashboardConfig): void;
  setBinding(binding: DashboardDataBinding | undefined): void;
}

export interface DashboardBuilderWidget {
  render(context: DashboardWidgetViewContext): ComponentChildren;
  fields?: readonly DashboardBuilderField[];
  defaultBinding?: DashboardDataBinding;
  /** Optional validation for fields required by this visualization. */
  validateBinding?(
    binding: DashboardDataBinding | undefined,
  ): string | undefined;
  settings?(context: DashboardWidgetSettingsContext): ComponentChildren;
}

export interface DashboardBuilderTemplate {
  id: string;
  title: string;
  document: DashboardDocument;
}

export interface DashboardBuilderProps {
  dashboard: DashboardBuilderContext['dashboard'];
  registry: DashboardRegistry;
  widgets: Readonly<Record<string, DashboardBuilderWidget>>;
  dataSources?: readonly DashboardBuilderSource[];
  templates?: readonly DashboardBuilderTemplate[];
  mode?: DashboardBuilderMode;
  onModeChange?(mode: DashboardBuilderMode): void;
  toolbar?(context: DashboardBuilderContext): ComponentChildren;
  /** Routes section widths through the grid's existing responsive behavior. */
  stackBelow?: number;
  ariaLabel?: string;
}
