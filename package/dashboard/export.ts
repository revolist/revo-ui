/** A capture adapter can be loaded by the application when an export is requested. */
export type DashboardCapture = (
  dashboard: HTMLElement,
  options: {
    filter: (element: HTMLElement) => boolean;
    pixelRatio: number;
    backgroundColor: string;
    waitForFonts: boolean;
  },
) => Promise<HTMLCanvasElement>;

export interface DashboardExportPage {
  /** PNG data URL for this page. */
  image: string;
  /** Rendered height as a fraction of the output area's width. */
  aspect: number;
}

export interface DashboardExportOptions {
  capture: DashboardCapture;
  /** Document title passed to the writer. */
  title: string;
  /** Output content area's height divided by its width. */
  pageAspect: number;
  /** Additional CSS selectors to exclude before the capture reads assets. */
  exclude?: readonly string[];
  /** Pixel density of the image. Defaults to 2 with a memory limit for large dashboards. */
  pixelRatio?: number;
  backgroundColor?: string;
}

const excluded = '[data-rv-export="false"], [data-rv-export-ignore]';
const maxPixels = 16_000_000;
const maxDimension = 8192;

function pixelDensity(root: HTMLElement, requested: number) {
  const { width, height } = root.getBoundingClientRect();
  if (width <= 0 || height <= 0) {
    throw new RangeError('The dashboard must be visible to export');
  }
  return Math.min(
    requested,
    Math.sqrt(maxPixels / (width * height)),
    maxDimension / Math.max(width, height),
  );
}

function readPage(
  canvas: HTMLCanvasElement,
  scratch: HTMLCanvasElement,
  offset: number,
  height: number,
) {
  if (offset === 0 && height === canvas.height) {
    return { image: canvas.toDataURL(), aspect: height / canvas.width };
  }
  scratch.height = height;
  const context = scratch.getContext('2d');
  if (!context) {
    throw new Error('Canvas rendering is unavailable');
  }
  const { width } = canvas;
  context.drawImage(canvas, 0, offset, width, height, 0, 0, width, height);
  return { image: scratch.toDataURL(), aspect: height / width };
}

function paginate(canvas: HTMLCanvasElement, pageAspect: number) {
  const { width, height } = canvas;
  if (!width || !height || width * height > maxPixels) {
    throw new RangeError('Dashboard image size is outside the export limits');
  }
  const rows = Math.max(1, Math.floor(width * pageAspect));
  if (Math.ceil(height / rows) > 100) {
    throw new RangeError('Dashboard export exceeds 100 pages');
  }
  const scratch = canvas.ownerDocument.createElement('canvas');
  scratch.width = width;
  const pages: DashboardExportPage[] = [];
  for (let offset = 0; offset < height; offset += rows) {
    pages.push(
      readPage(canvas, scratch, offset, Math.min(rows, height - offset)),
    );
  }
  return pages;
}

/** Capture the rendered dashboard and hand paginated images to the application's file writer. */
export async function exportDashboard(
  root: HTMLElement,
  {
    capture,
    title,
    pageAspect,
    exclude = [],
    pixelRatio = 2,
    backgroundColor = '#fff',
  }: DashboardExportOptions,
  write: (
    pages: readonly DashboardExportPage[],
    title: string,
  ) => Promise<Blob>,
): Promise<Blob> {
  const selector = [excluded, ...exclude].join(', ');
  if (root.closest(selector)) {
    throw new RangeError('This dashboard is excluded from export');
  }
  if (
    ![pixelRatio, pageAspect].every(
      (value) => Number.isFinite(value) && value > 0,
    )
  ) {
    throw new RangeError('Invalid dashboard export dimensions');
  }
  const canvas = await capture(root, {
    filter: (node) => node.nodeType !== 1 || !node.matches(selector),
    pixelRatio: pixelDensity(root, pixelRatio),
    backgroundColor,
    waitForFonts: true,
  });
  return write(paginate(canvas, pageAspect), title);
}
