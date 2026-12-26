const stylesheetId = 'rv-pdfjs-viewer-styles';
let loadingStyles: Promise<void> | undefined;

async function installPdfStyles() {
  const { default: url } = await import('pdfjs-dist/web/pdf_viewer.css?url');
  const response = await fetch(url, { headers: { Accept: 'text/css' } });
  if (!response.ok) {
    throw new Error('Could not load the PDF viewer styles');
  }
  const css = await response.text();
  const style = document.createElement('style');
  style.id = stylesheetId;
  // PDF.js sets a document-wide color scheme, which otherwise changes native
  // controls and scrollbars outside the viewer when the host uses another theme.
  style.textContent = css.replace(
    /(:root\s*\{)([^}]*)\}/g,
    (_match, start: string, declarations: string) =>
      `${start}${declarations.replace(/color-scheme\s*:\s*light\s+dark\s*;?/g, '')}}`,
  );
  document.head.append(style);
}

/** Keep PDF.js (and its browser-only globals) out of initial UI/SSR imports. */
export async function loadPdfRuntime() {
  const pdf = await import('pdfjs-dist');
  // The generic viewer reads globalThis.pdfjsLib, set by the core build.
  const viewer = await import('pdfjs-dist/web/pdf_viewer.mjs');
  if (!document.getElementById(stylesheetId)) {
    loadingStyles ??= installPdfStyles().finally(() => {
      loadingStyles = undefined;
    });
    await loadingStyles;
  }
  return { ...pdf, ...viewer };
}
export type PdfRuntime = Awaited<ReturnType<typeof loadPdfRuntime>>;
