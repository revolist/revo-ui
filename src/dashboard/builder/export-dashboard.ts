import { exportDashboard, type DashboardExportPage } from '@revolist/ui/native';

const excluded = [
  '.rv-dashboard-builder-menu',
  '.rv-dashboard-builder-status',
  '.rv-dashboard-builder-error',
  '.rv-dashboard-builder-palette',
  '.rv-dashboard-builder-toolbar',
  '.rv-dashboard-builder-card-header input',
  '[data-rv-resize]',
  '[data-rv-replace]',
];

const title = 'Financial reporting dashboard';
type Format = 'pdf' | 'pptx';

async function createPdf(root: HTMLElement) {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([
    import('html-to-image'),
    import('jspdf'),
  ]);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  pdf.setProperties({ title });
  const margin = 20;
  const width = pdf.internal.pageSize.getWidth() - 2 * margin;
  const height = pdf.internal.pageSize.getHeight() - 2 * margin;
  return exportDashboard(
    root,
    {
      capture: toCanvas,
      title,
      pageAspect: height / width,
      exclude: excluded,
    },
    async (pages) => {
      pages.forEach(({ image, aspect }, index) => {
        if (index > 0) {
          pdf.addPage();
        }
        pdf.addImage(image, 'PNG', margin, margin, width, width * aspect);
      });
      return pdf.output('blob');
    },
  );
}

function slideImage(page: DashboardExportPage) {
  const margin = 0.25;
  const width = 13.3333333333 - 2 * margin;
  return {
    data: page.image,
    x: margin,
    y: margin,
    w: width,
    h: width * page.aspect,
  };
}

async function createPowerPoint(root: HTMLElement) {
  const [{ toCanvas }, { default: PptxGenJS }] = await Promise.all([
    import('html-to-image'),
    import('pptxgenjs'),
  ]);
  const doc = new PptxGenJS();
  doc.layout = 'LAYOUT_WIDE';
  doc.title = title;
  const pageAspect = 7 / (13.3333333333 - 0.5);
  return exportDashboard(
    root,
    {
      capture: toCanvas,
      title,
      pageAspect,
      exclude: excluded,
    },
    async (pages) => {
      for (const page of pages) {
        doc.addSlide().addImage(slideImage(page));
      }
      const result = await doc.write({ outputType: 'blob', compression: true });
      if (!(result instanceof Blob)) {
        throw new Error('PowerPoint export did not return a file');
      }
      return result;
    },
  );
}

export async function downloadDashboard(host: HTMLElement, format: Format) {
  const canvas = host.querySelector<HTMLElement>('.rv-dashboard-builder-grid');
  if (
    !canvas ||
    !canvas.querySelector(
      '[data-rv-dashboard-card]:not([data-rv-export="false"])',
    )
  ) {
    throw new Error('Add an exportable widget first');
  }
  const file = await (format === 'pdf'
    ? createPdf(canvas)
    : createPowerPoint(canvas));
  const view = host.ownerDocument.defaultView!;
  const link = host.ownerDocument.createElement('a');
  const url = view.URL.createObjectURL(file);
  link.href = url;
  link.download = `financial-dashboard.${format}`;
  link.click();
  view.setTimeout(() => view.URL.revokeObjectURL(url), 1000);
}
