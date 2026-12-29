import { copyJson, integer, record, string } from './json';
import type {
  DashboardConfig,
  DashboardRegistry,
  DashboardWidgetDefinition,
  DashboardWidgetSize,
} from './types';

function validSize(size: DashboardWidgetSize) {
  return size && integer(size.width, 1) && integer(size.height, 1);
}

function checkSizes(definition: DashboardWidgetDefinition) {
  const { defaultSize, minSize, maxSize } = definition;
  if (!validSize(defaultSize)) {
    throw new RangeError('Expected a valid default widget size');
  }
  if (minSize && !validSize(minSize)) {
    throw new RangeError('Expected a valid minimum widget size');
  }
  if (maxSize && !validSize(maxSize)) {
    throw new RangeError('Expected a valid maximum widget size');
  }
  if (!within(defaultSize, minSize, maxSize)) {
    throw new RangeError('Default widget size is outside its constraints');
  }
}

function within(
  size: DashboardWidgetSize,
  min?: DashboardWidgetSize,
  max?: DashboardWidgetSize,
) {
  return (['width', 'height'] as const).every(
    (axis) =>
      size[axis] >= (min?.[axis] ?? 1) &&
      size[axis] <= (max?.[axis] ?? Infinity),
  );
}

export function checkConfig(
  config: unknown,
  definition?: DashboardWidgetDefinition,
): asserts config is DashboardConfig {
  if (!record(config)) {
    throw new TypeError('Expected a widget configuration object');
  }
  if (
    definition?.validateConfig &&
    !definition.validateConfig(config as DashboardConfig)
  ) {
    throw new RangeError(`Invalid configuration for "${definition.type}"`);
  }
}

/** Register serializable widget defaults and host-owned configuration policies. */
export function createDashboardRegistry(
  definitions: readonly DashboardWidgetDefinition[],
): DashboardRegistry {
  const entries = new Map<string, DashboardWidgetDefinition>();
  for (const definition of definitions) {
    const { type, title, defaultSize, minSize, maxSize, capabilities } =
      definition;
    if (!string(type) || !string(title) || entries.has(type)) {
      throw new RangeError('Expected a unique widget type and a title');
    }
    checkSizes(definition);
    const defaultConfig = copyJson(definition.defaultConfig ?? {});
    checkConfig(defaultConfig, definition);
    entries.set(
      type,
      Object.freeze({
        ...definition,
        defaultConfig,
        defaultSize: Object.freeze({ ...defaultSize }),
        minSize: minSize && Object.freeze({ ...minSize }),
        maxSize: maxSize && Object.freeze({ ...maxSize }),
        capabilities: capabilities && Object.freeze({ ...capabilities }),
      }),
    );
  }
  const list = Object.freeze([...entries.values()]);
  return {
    get: (type) => entries.get(type),
    has: (type) => entries.has(type),
    list: () => list,
  };
}

export function requireDefinition(registry: DashboardRegistry, type: string) {
  const found = registry.get(type);
  if (!found) {
    throw new RangeError(`Unknown dashboard widget type "${type}"`);
  }
  return found;
}
