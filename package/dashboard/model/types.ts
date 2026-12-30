import type { DashboardGapFill, DashboardWidget } from '../layout';

export type DashboardJson =
  | null
  | boolean
  | number
  | string
  | readonly DashboardJson[]
  | DashboardConfig;

export interface DashboardConfig {
  readonly [key: string]: DashboardJson;
}

export interface DashboardFilter {
  readonly id: string;
  readonly field: string;
  readonly value: DashboardJson;
  readonly operator?: 'eq' | 'in' | 'between';
  readonly source?: string;
}

export interface DashboardDataBinding {
  readonly source: string;
  readonly dimensions?: readonly string[];
  readonly measures?: readonly string[];
  readonly filters?: readonly DashboardFilter[];
}

export interface DashboardSection {
  readonly id: string;
  readonly title: string;
  readonly collapsed?: boolean;
}

export interface DashboardModelWidget extends Readonly<DashboardWidget> {
  readonly type: string;
  readonly config: DashboardConfig;
  readonly dataBinding?: DashboardDataBinding;
  readonly sectionId?: string;
  readonly dashboard?: DashboardDocument;
}

export interface DashboardSettings {
  readonly columns?: number;
  readonly float?: boolean;
  readonly gapFill?: DashboardGapFill;
  readonly collision?: 'auto' | 'push' | 'swap' | 'prevent' | 'reorder';
  readonly compaction?: 'vertical' | 'none';
}

export interface DashboardBreakpointLayout {
  readonly id: string;
  readonly columns: number;
  readonly items: readonly Readonly<DashboardWidget>[];
}

export interface DashboardDocument {
  readonly schemaVersion: 1;
  readonly id: string;
  /** An opaque, monotonic persistence revision. Local edits leave it unchanged. */
  readonly revision: number;
  readonly settings: DashboardSettings;
  readonly widgets: readonly DashboardModelWidget[];
  readonly breakpointLayouts?: readonly DashboardBreakpointLayout[];
  readonly filters?: readonly DashboardFilter[];
  readonly sections?: readonly DashboardSection[];
}

export interface DashboardWidgetSize {
  readonly width: number;
  readonly height: number;
}

export interface DashboardWidgetDefinition {
  readonly type: string;
  readonly title: string;
  readonly category?: string;
  readonly defaultSize: DashboardWidgetSize;
  readonly minSize?: DashboardWidgetSize;
  readonly maxSize?: DashboardWidgetSize;
  readonly defaultConfig?: DashboardConfig;
  readonly validateConfig?: (config: DashboardConfig) => boolean;
  /** Convert previous widget settings and binding when changing type. */
  readonly migrateConfig?: (previous: DashboardModelWidget) => {
    config?: DashboardConfig;
    dataBinding?: DashboardDataBinding | null;
  };
  readonly capabilities?: {
    readonly resize?: boolean;
    readonly duplicate?: boolean;
    readonly replace?: boolean;
    readonly export?: boolean;
  };
}

export interface DashboardRegistry {
  get(type: string): DashboardWidgetDefinition | undefined;
  has(type: string): boolean;
  list(): readonly DashboardWidgetDefinition[];
}

export interface DashboardAdd {
  action: 'add';
  id: string;
  type: string;
  config?: DashboardConfig;
  dataBinding?: DashboardDataBinding;
  sectionId?: string;
  position?: Pick<DashboardWidget, 'x' | 'y'>;
}

export type DashboardCommand =
  | DashboardAdd
  | { action: 'remove' | 'resetWidget'; id: string }
  | {
      action: 'replace';
      id: string;
      type: string;
      config?: DashboardConfig;
      dataBinding?: DashboardDataBinding | null;
      resize?: boolean;
    }
  | {
      action: 'configure';
      id: string;
      config: DashboardConfig;
      dataBinding?: DashboardDataBinding | null;
    }
  | { action: 'duplicate'; id: string; newId: string }
  | { action: 'lock'; id: string; locked: boolean }
  | { action: 'move'; id: string; x: number; y: number }
  | { action: 'resize'; id: string; width: number; height: number }
  | { action: 'swap'; id: string; otherId: string }
  | { action: 'moveGroup'; ids: readonly string[]; dx: number; dy: number }
  | { action: 'sendToSection'; id: string; sectionId?: string }
  | {
      action: 'layout';
      layout: readonly DashboardWidget[];
      sectionId?: string;
      breakpoint?: string;
      columns?: number;
      add?: DashboardAdd;
      removeId?: string;
    }
  | { action: 'settings'; settings: Partial<DashboardSettings> }
  | { action: 'filters'; filters: readonly DashboardFilter[] }
  | { action: 'sections'; sections: readonly DashboardSection[] }
  | { action: 'arrange'; sectionId?: string }
  | { action: 'nested'; id: string; dashboard?: DashboardDocument };

export interface DashboardTemplate {
  readonly id: string;
  readonly title: string;
  readonly document: DashboardDocument;
}
