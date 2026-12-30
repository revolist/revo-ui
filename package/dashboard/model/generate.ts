import { validateDashboard } from './document';
import type {
  DashboardDocument,
  DashboardDataBinding,
  DashboardFilter,
  DashboardRegistry,
} from './types';

export interface DashboardGenerationRequest {
  prompt: string;
  /** Host schema descriptors only. No raw application records are required. */
  sources?: readonly { id: string; fields?: readonly string[] }[];
}

export type DashboardGenerator = (
  request: DashboardGenerationRequest & {
    widgets: readonly {
      type: string;
      title: string;
      defaultSize: { width: number; height: number };
    }[];
    signal?: AbortSignal;
  },
) => Promise<unknown>;

function checkFilter(
  filter: DashboardFilter,
  sources: ReadonlyMap<string, ReadonlySet<string> | undefined>,
  fallback?: string,
) {
  const id = filter.source ?? fallback;
  const known = id
    ? sources.has(id) && (sources.get(id)?.has(filter.field) ?? true)
    : [...sources.values()].every(
        (fields) => fields?.has(filter.field) ?? true,
      );
  if (!known) {
    throw new RangeError('Generated dashboard uses an unknown filter field');
  }
}

function checkBinding(
  binding: DashboardDataBinding,
  sources: ReadonlyMap<string, ReadonlySet<string> | undefined>,
) {
  const { source, dimensions = [], measures = [], filters = [] } = binding;
  const fields = sources.get(source);
  if (
    !sources.has(source) ||
    (fields && [...dimensions, ...measures].some((field) => !fields.has(field)))
  ) {
    throw new RangeError('Generated dashboard uses an unknown data binding');
  }
  for (const filter of filters) {
    checkFilter(filter, sources, source);
  }
}

function checkSources(
  document: DashboardDocument,
  sources: ReadonlyMap<string, ReadonlySet<string> | undefined>,
) {
  for (const filter of document.filters ?? []) {
    checkFilter(filter, sources);
  }
  for (const { dataBinding, dashboard } of document.widgets) {
    if (dataBinding) {
      checkBinding(dataBinding, sources);
    }
    if (dashboard) {
      checkSources(dashboard, sources);
    }
  }
}

/** Validate an AI proposal before returning it for the user to preview and apply. */
export async function generateDashboard(
  generator: DashboardGenerator,
  request: DashboardGenerationRequest,
  registry: DashboardRegistry,
  signal?: AbortSignal,
): Promise<DashboardDocument> {
  const widgets = registry.list().map(({ type, title, defaultSize }) => ({
    type,
    title,
    defaultSize,
  }));
  const sources = new Map(
    request.sources?.map(({ id, fields }) => [
      id,
      fields ? new Set(fields) : undefined,
    ]),
  );
  signal?.throwIfAborted();
  const proposal = await generator({ ...request, widgets, signal });
  signal?.throwIfAborted();
  const document = validateDashboard(proposal, registry);
  checkSources(document, sources);
  return document;
}
