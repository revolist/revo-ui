import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const demo = '/components/financial-reporting-dashboard/';

test('downloads the visible reporting dashboard as PDF and PowerPoint', async ({
  page,
}) => {
  await page.goto(demo);
  const report = page.getByRole('region', {
    name: 'Financial reporting dashboard',
    exact: true,
  });
  await expect(
    report.getByRole('article', { name: 'Total revenue' }),
  ).toBeVisible();

  const pdfDownload = page.waitForEvent('download');
  await report.getByRole('button', { name: 'Export PDF', exact: true }).click();
  const pdf = await pdfDownload;
  expect(pdf.suggestedFilename()).toBe('financial-dashboard.pdf');
  const pdfBytes = await readFile((await pdf.path())!);
  expect(pdfBytes.toString('ascii', 0, 5)).toBe('%PDF-');
  expect(pdfBytes.includes(Buffer.from('/Subtype /Image'))).toBe(true);

  const pptxDownload = page.waitForEvent('download');
  await report
    .getByRole('button', { name: 'Export PowerPoint', exact: true })
    .click();
  const pptx = await pptxDownload;
  expect(pptx.suggestedFilename()).toBe('financial-dashboard.pptx');
  const pptxBytes = await readFile((await pptx.path())!);
  expect(pptxBytes.subarray(0, 4)).toEqual(
    Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  );
  expect(pptxBytes.includes(Buffer.from('ppt/slides/slide1.xml'))).toBe(true);
  expect(pptxBytes.includes(Buffer.from('ppt/media/image-1-1.png'))).toBe(true);
});
