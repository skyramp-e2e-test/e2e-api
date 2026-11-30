// The page's item count line, shown in words by formatCount (e2e-frontend/public/format-count.js).
// Both tests need an exact number of items in the shared store, so they empty it first and run one at a time.
import { test, expect, getBaseUrl, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { APIRequestContext, Page } from '@playwright/test';

const baseUrl = getBaseUrl('SKYRAMP_TEST_SERVICE_URL_UI', getBaseUrl('SKYRAMP_TEST_SERVICE_URL_FRONTEND', 'http://localhost:8080'));
const apiUrl = getBaseUrl('SKYRAMP_TEST_SERVICE_URL_API', 'http://localhost:3000');

test.describe.configure({ mode: 'serial' });

async function deleteItems(request: APIRequestContext, keep: (item: { id: string; name: string }) => boolean = () => false) {
  const res = await request.get(`${apiUrl}/api/items`);
  expect(res.status()).toBe(200);
  for (const item of await res.json()) {
    if (!keep(item)) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

async function addItem(page: Page, name: string) {
  const posted = page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname === '/api/items');
  await page.getByTestId('item-name-input').fill(name);
  await page.getByRole('button', { name: 'Add' }).click();
  expect((await posted).postDataJSON()).toEqual({ name });
  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
}

test('the count line shows the item count in words on load, after each add and after a reload', async ({ page, request }) => {
  test.setTimeout(60000);
  page = newSkyrampPlaywrightPage(page);
  const run = Date.now();
  const alpha = `Alpha ${run}`;
  const beta = `Beta ${run}`;
  const count = page.getByTestId('item-count');
  const countValue = page.getByTestId('item-count-value');
  const items = page.getByTestId('item-list').getByTestId('item');

  await deleteItems(request);
  try {
    await test.step('1. open the page on an empty store', async () => {
      await page.goto(`${baseUrl}/`);
      await expect(count).toHaveAttribute('data-state', 'ok');
      await expect.soft(count).toHaveText('Total: No items');
      await expect.soft(count).toHaveAttribute('data-count', '0');
      await expect.soft(page.getByTestId('empty-state')).toHaveText('No items yet.');
      await expect.soft(page.getByTestId('empty-state')).toBeVisible();
      await expect.soft(items).toHaveCount(0);
    });

    await test.step('2. add the first item', async () => {
      await addItem(page, alpha);
      await expect.soft(items).toHaveText([alpha]);
      await expect.soft(count).toHaveText('Total: 1 item');
      await expect.soft(count).toHaveAttribute('data-count', '1');
    });

    await test.step('3. add a second item', async () => {
      await addItem(page, beta);
      await expect.soft(items).toHaveText([alpha, beta]);
      await expect.soft(count).toHaveText('Total: 2 items');
      await expect.soft(count).toHaveAttribute('data-count', '2');
      await expect.soft(page.getByTestId('empty-state')).toBeHidden();
    });

    await test.step('4. reload the page', async () => {
      await page.goto(`${baseUrl}/`);
      await expect.soft(page.getByTestId('page-title')).toHaveText('Items');
      await expect.soft(count).toHaveAttribute('data-state', 'ok');
      await expect.soft(count).toHaveText('Total: 2 items');
      await expect.soft(count).toHaveAttribute('data-count', '2');
      await expect.soft(countValue).toHaveText('2 items');
      await expect.soft(items).toHaveText([alpha, beta]);
      await expect.soft(page.getByTestId('empty-state')).toBeHidden();
    });
  } finally {
    await deleteItems(request);
  }
});

test('a count of 1,234 items is shown with a thousands separator', async ({ page, request }) => {
  test.setTimeout(120000);
  page = newSkyrampPlaywrightPage(page);
  const run = Date.now();

  await deleteItems(request);
  try {
    for (let i = 0; i < 1234; i += 1) {
      const res = await request.post(`${apiUrl}/api/items`, { data: { name: `Bulk ${run} ${i}` } });
      expect(res.status()).toBe(201);
    }
    await page.goto(`${baseUrl}/`);
    const count = page.getByTestId('item-count');
    await expect(count).toHaveAttribute('data-state', 'ok');
    await expect(count).toHaveAttribute('data-count', '1234');
    await expect(page.getByTestId('item-count-value')).toHaveText('1,234 items');
    await expect(count).toHaveText('Total: 1,234 items');
  } finally {
    await deleteItems(request);
  }
});
