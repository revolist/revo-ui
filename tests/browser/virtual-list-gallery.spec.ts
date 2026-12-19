import { test, expect } from './gallery-test';

test('the gallery Listbox mounts a window and reaches the last of 5,000 assets', async ({
  page,
}) => {
  await page.goto('/components/tabs-and-lists/#example-virtualized-list');
  const example = page.locator('#example-virtualized-list');
  await expect(
    example.getByRole('heading', { name: 'Virtualized list' }),
  ).toBeVisible();
  const list = example.getByRole('listbox', { name: 'Assets' });
  const options = list.getByRole('option');
  const last = list.getByRole('option', { name: 'Asset 05000' });
  await expect.poll(() => options.count()).toBeGreaterThan(0);
  expect(await options.count()).toBeLessThan(60);
  await expect(last).toHaveCount(0);
  const count = example.getByText('of 5,000 options mounted in the DOM');
  const currentCount = async () =>
    (await count.textContent())?.replace(/\s+/g, ' ').trim() ===
    `${await options.count()} of 5,000 options mounted in the DOM`;
  await expect.poll(currentCount).toBe(true);

  await list.focus();
  await list.press('End');
  await expect(last).toBeInViewport();
  await expect(last).toHaveAttribute('aria-posinset', '5000');
  await expect(last).toHaveAttribute('aria-setsize', '5000');
  await expect(last).toHaveAttribute('aria-selected', 'true');
  expect(await options.count()).toBeLessThan(60);
  await expect.poll(currentCount).toBe(true);
});
