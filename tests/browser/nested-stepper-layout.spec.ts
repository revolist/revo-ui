import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`nested workflow tasks remain readable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/components/stepper/');
    for (const id of ['nested-phase-tasks', 'expandable-phase-tasks']) {
      const example = page.locator(`#example-${id}`);
      const tasks = example.getByRole('navigation', { name: 'Prepare tasks' });
      const taskWidth = await tasks.evaluate(
        (node) => node.getBoundingClientRect().width,
      );
      expect(taskWidth).toBeGreaterThan(210);
      const text = tasks.getByText('Collect requirements', { exact: true });
      const box = await text.boundingBox();
      expect(box!.height).toBeLessThan(24);
      await example.getByRole('button', { name: 'Next task' }).click();
      await expect(
        example.getByText('Task 2 of 17: Assign owner'),
      ).toBeVisible();
      await example.getByRole('button', { name: 'Previous task' }).click();
      await expect(
        example.getByText('Task 1 of 17: Confirm scope'),
      ).toBeVisible();
    }
  });
}
