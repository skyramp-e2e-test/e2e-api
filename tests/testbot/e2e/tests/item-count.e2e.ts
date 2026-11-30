// The frontend's item count line, read in words (e2e-frontend public/format-count.js).
// These tests set the API's whole item list (the count is of every item), so they run one at a time.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { APIRequestContext, Page } from '@playwright/test';

const uiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_UI || 'http://localhost:8080';
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_API || 'http://localhost:3000';

test.describe.configure({ mode: 'serial' });

async function emptyItems(request: APIRequestContext) {
  const res = await request.get(`${apiUrl}/api/items`);
  expect(res.status()).toBe(200);
  for (const item of await res.json()) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
  const count = await request.get(`${apiUrl}/api/items/count`);
  expect(await count.json()).toEqual({ count: 0 });
}

async function addItem(page: Page, name: string) {
  await page.getByPlaceholder('Item name').fill(name);
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith('/api/items') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Add' }).click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
}

test.beforeEach(async ({ request }) => {
  await emptyItems(request);
});

test.afterEach(async ({ request }) => {
  await emptyItems(request);
});

test('with no items the count line reads "Total: No items"', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  await page.goto(`${uiUrl}/`);
  const count = page.getByTestId('item-count');
  await expect(count).toHaveAttribute('data-state', 'ok');
  await expect(count).toHaveText('Total: No items');
  await expect(page.getByTestId('item-count-value')).toHaveText('No items');
  await expect(count).toHaveAttribute('data-count', '0');
  await expect(page.getByText('No items yet.')).toBeVisible();
});

test('a count of 1,234 is shown grouped with a comma', async ({ page, request }) => {
  test.setTimeout(120000);
  for (let n = 0; n < 1234; n += 1) {
    const res = await request.post(`${apiUrl}/api/items`, { data: { name: `Bulk ${n}` } });
    expect(res.status()).toBe(201);
  }
  page = newSkyrampPlaywrightPage(page);
  await page.goto(`${uiUrl}/`);
  const count = page.getByTestId('item-count');
  await expect(count).toHaveAttribute('data-state', 'ok');
  await expect(count).toHaveText('Total: 1,234 items');
  await expect(count).toHaveAttribute('data-count', '1234');
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', '1234');
});

test('adding items updates the count in words, and it stays after a reload', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const count = page.getByTestId('item-count');
  const items = page.getByTestId('item');

  await test.step('1. open the page with no items', async () => {
    await page.goto(`${uiUrl}/`);
    await expect.soft(count).toHaveAttribute('data-state', 'ok');
    await expect.soft(count).toHaveText('Total: No items');
    await expect.soft(count).toHaveAttribute('data-count', '0');
    await expect.soft(page.getByText('No items yet.')).toBeVisible();
    await expect.soft(items).toHaveCount(0);
  });

  await test.step('2. add Alpha', async () => {
    await addItem(page, 'Alpha');
    await expect.soft(page.getByRole('status')).toHaveText('Added "Alpha"');
    await expect.soft(items).toHaveText(['Alpha']);
    await expect.soft(count).toHaveText('Total: 1 item');
    await expect.soft(count).toHaveAttribute('data-count', '1');
    await expect.soft(page.getByText('No items yet.')).toBeHidden();
  });

  await test.step('3. add Beta', async () => {
    await addItem(page, 'Beta');
    await expect.soft(page.getByRole('status')).toHaveText('Added "Beta"');
    await expect.soft(items).toHaveText(['Alpha', 'Beta']);
    await expect.soft(count).toHaveText('Total: 2 items');
    await expect.soft(count).toHaveAttribute('data-count', '2');
  });

  await test.step('4. reload the page', async () => {
    await page.goto(`${uiUrl}/`);
    await expect.soft(page.getByRole('heading', { name: 'Items' })).toBeVisible();
    await expect.soft(count).toHaveAttribute('data-state', 'ok');
    await expect.soft(count).toHaveText('Total: 2 items');
    await expect.soft(count).toHaveAttribute('data-count', '2');
    await expect.soft(page.getByTestId('item-count-value')).toHaveText('2 items');
    await expect.soft(items).toHaveText(['Alpha', 'Beta']);
    await expect.soft(page.getByTestId('item-list')).toHaveAttribute('data-count', '2');
    await expect.soft(page.getByText('No items yet.')).toBeHidden();
    await expect.soft(page.getByRole('status')).toHaveText('');
  });
});
