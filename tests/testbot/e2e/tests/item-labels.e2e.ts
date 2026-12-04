// Item labels on the e2e-frontend items page are shown without leading or trailing whitespace.
import { test, expect, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { APIRequestContext, Page } from '@playwright/test';

const frontendUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || 'http://localhost:8080';
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || 'http://localhost:3000';

/** Answers the page's GET /api/items with `items` and GET /api/items/count with their count. */
async function scriptItems(page: Page, items: unknown[]) {
  await page.route('**/api/items', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: items }) : route.continue(),
  );
  await page.route('**/api/items/count', (route) => route.fulfill({ json: { count: items.length } }));
}

/** The exact textContent of every item in the list, without whitespace normalisation. */
async function itemTexts(page: Page): Promise<(string | null)[]> {
  return page.getByTestId('item').evaluateAll((els) => els.map((e) => e.textContent));
}

async function openWithItems(page: Page, items: unknown[]) {
  await scriptItems(page, items);
  await page.goto(`${frontendUrl}/`);
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', String(items.length));
}

async function deleteItemsNamed(request: APIRequestContext, name: string) {
  const res = await request.get(`${apiUrl}/api/items`);
  const items: { id: string; name: string }[] = await res.json();
  for (const item of items.filter((i) => i.name === name)) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

function uniqueName() {
  return `Trim journey item ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

test.describe('item labels', () => {
  test.beforeEach(async ({ page }) => {
    page.setDefaultTimeout(15000);
  });

  test('string item labels are shown without leading or trailing whitespace', async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    await openWithItems(page, ['  Apple  ', '\tBanana\n']);
    await expect.poll(() => itemTexts(page)).toEqual(['Apple', 'Banana']);
  });

  test('number and boolean items are shown as their string form', async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    await openWithItems(page, [42, true]);
    await expect.poll(() => itemTexts(page)).toEqual(['42', 'true']);
    await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ok');
  });

  test('an object item name is shown without leading or trailing whitespace', async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    await openWithItems(page, [{ id: '1', name: '  Padded name  ' }]);
    await expect.poll(() => itemTexts(page)).toEqual(['Padded name']);
  });

  test('an object item title is shown without leading or trailing whitespace', async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    await openWithItems(page, [{ id: '2', title: '  Titled  ' }]);
    await expect.poll(() => itemTexts(page)).toEqual(['Titled']);
  });

  test('an item added through the form is shown with its trimmed name', async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName();
    try {
      await page.goto(`${frontendUrl}/`);
      await page.getByTestId('item-name-input').fill(`   ${name}   `);
      const post = page.waitForRequest((r) => r.url().endsWith('/api/items') && r.method() === 'POST');
      await page.getByTestId('add-item-submit').click();
      expect((await post).postDataJSON()).toEqual({ name });
      await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
      await expect.poll(async () => (await itemTexts(page)).filter((t) => t === name)).toEqual([name]);
    } finally {
      await deleteItemsNamed(request, name);
    }
  });

  test('user sees trimmed labels in the list, then adds an item and sees its trimmed name', async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName();
    const seeded = uniqueName();
    try {
      // The real API trims names it stores, so the seeded item reaches the page as the API returns it.
      const created = await request.post(`${apiUrl}/api/items`, { data: { name: `  ${seeded}  ` } });
      expect(created.status()).toBe(201);
      await test.step('1. open the items page and see the seeded item label exactly', async () => {
        await page.goto(`${frontendUrl}/`);
        await expect.soft.poll(async () => (await itemTexts(page)).filter((t) => t?.includes(seeded))).toEqual([seeded]);
      });
      await test.step('2. add an item with a padded name through the form', async () => {
        await page.getByTestId('item-name-input').fill(`   ${name}   `);
        const post = page.waitForRequest((r) => r.url().endsWith('/api/items') && r.method() === 'POST');
        await page.getByTestId('add-item-submit').click();
        expect.soft((await post).postDataJSON()).toEqual({ name });
        await expect.soft(page.getByTestId('status')).toHaveText(`Added "${name}"`);
        await expect.soft.poll(async () => (await itemTexts(page)).filter((t) => t === name)).toEqual([name]);
      });
    } finally {
      await deleteItemsNamed(request, name);
      await deleteItemsNamed(request, seeded);
    }
  });
});
