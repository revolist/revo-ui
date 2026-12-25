import { runtimeColors } from './runtime-palette';

/** Built-in colors; preserve concrete values for portable drawings and persisted defaults. */
export const CHART_SERIES_COLORS = {
  violet: runtimeColors.hex6647f0,
  orange: runtimeColors.hexfc6d2d,
  blue: runtimeColors.hex0091ff,
  magenta: runtimeColors.hexff02f0,
  teal: runtimeColors.hex00b8a6,
  yellow: runtimeColors.hexf5b700,
  pink: runtimeColors.hexe14b8d,
  indigo: runtimeColors.hex6c78f4,
} as const;

export const CHART_THEME_LIGHT = {
  background: runtimeColors.white,
  foreground: runtimeColors.hex171717,
  muted: runtimeColors.hex666666,
  grid: runtimeColors.hexe0e0e0,
} as const;

export const CHART_THEME_DARK = {
  background: runtimeColors.hex1b1b1f,
  foreground: runtimeColors.hexf5f5f5,
  muted: runtimeColors.hexa3a3a3,
  grid: runtimeColors.hex404040,
} as const;

export const CHART_GEOGRAPHIC_COLORS = {
  markLight: runtimeColors.hex4285d4,
  markDark: runtimeColors.hex60a5fa,
  heatLight: runtimeColors.hexe8590c,
  heatDark: runtimeColors.hexfb923c,
} as const;

export const CHART_DRAWING_COLORS = {
  black: runtimeColors.black,
  white: runtimeColors.white,
  annotation: runtimeColors.watermarkForeground,
  textFallback: runtimeColors.hex171717,
} as const;

export const chartPalettes = [
  {
    id: 'chart-series',
    title: 'Chart series',
    usage:
      'Ordered categorical series defaults; public DEFAULT_PALETTE retains its original order.',
    colors: CHART_SERIES_COLORS,
    consumers: ['Charts renderer DEFAULT_PALETTE', 'Charts WebGL focus'],
  },
  {
    id: 'chart-theme-light',
    title: 'Chart drawing · light',
    usage: 'Portable drawing surfaces, text, muted labels and grid lines.',
    colors: CHART_THEME_LIGHT,
    consumers: ['Charts renderer theme', 'Pivot chart theme'],
  },
  {
    id: 'chart-theme-dark',
    title: 'Chart drawing · dark',
    usage: 'Portable dark drawing surfaces, text, muted labels and grid lines.',
    colors: CHART_THEME_DARK,
    consumers: ['Charts renderer theme', 'Pivot chart theme'],
  },
  {
    id: 'chart-geographic',
    title: 'Geographic layers',
    usage: 'Default map markers and heat colors for light and dark charts.',
    colors: CHART_GEOGRAPHIC_COLORS,
    consumers: ['Charts geographic renderer'],
  },
  {
    id: 'chart-drawing',
    title: 'Chart drawing primitives',
    usage: 'Contrast text, SVG annotations, organization shadows.',
    colors: CHART_DRAWING_COLORS,
    consumers: [
      'Charts annotations and analysis',
      'Charts treemap labels',
      'Charts organization shadows',
    ],
  },
] as const;
