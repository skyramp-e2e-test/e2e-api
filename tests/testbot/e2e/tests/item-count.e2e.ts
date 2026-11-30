import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { Page } from '@playwright/test';

const baseUrl =
  process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || 'http://localhost:8080';
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || 'http://localhost:3000';

// The words the PR description gives for a count: "No items", "1 item", "1,234 items".
function countInWords(n: number): string {
  if (n === 0) return 'No items';
  if (n === 1) return '1 item';
  return `${n.toLocaleString('en-US')} items`;
}

const run = Date.now().toString(36);
const apple = `Apple tb-${run}`;
const banana = `Banana tb-${run}`;

test.describe('item count in words on the items page', () => {
  test.afterAll(async ({ request }) => {
    const items = await (await request.get(`${apiUrl}/api/items`)).json();
    for (const item of items) {
      if (item.name === apple || item.name === banana) await request.delete(`${apiUrl}/api/items/${item.id}`);
    }
  });

  test('adding items updates the count in words, and it holds after a reload', async ({ page: rawPage, request }) => {
    const page: Page = newSkyrampPlaywrightPage(rawPage);
    // The store is in-memory and shared: start from whatever count the API holds now.
    const start: number = (await (await request.get(`${baseUrl}/api/items/count`)).json()).count;
    const count = page.getByTestId('item-count');
    const countValue = page.getByTestId('item-count-value');
    const status = page.getByTestId('status');
    const listItems = page.getByTestId('item-list').getByTestId('item');

    const addItem = async (name: string) => {
      await page.getByPlaceholder('Item name').fill(name);
      const posted = page.waitForResponse((r) => r.url().endsWith('/api/items') && r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Add' }).click();
      const response = await posted;
      checkRequestPayload(response.request().postDataJSON(), { name });
    };

    await test.step('1. open the items page and see the starting count in words', async () => {
      await page.goto(`${baseUrl}/`);
      await expect.soft(count).toHaveText(`Total: ${countInWords(start)}`);
      await expect.soft(countValue).toHaveText(countInWords(start));
      if (start === 0) {
        await expect.soft(page.getByTestId('empty-state')).toBeVisible();
        await expect.soft(page.getByTestId('empty-state')).toHaveText('No items yet.');
        await expect.soft(listItems).toHaveCount(0);
      }
    });

    await test.step('2. add the first item and see the count read one more', async () => {
      await addItem(apple);
      await expect.soft(status).toHaveText(`Added "${apple}"`);
      await expect.soft(count).toHaveText(`Total: ${countInWords(start + 1)}`);
      await expect.soft(countValue).toHaveText(countInWords(start + 1));
      await expect.soft(listItems.filter({ hasText: apple })).toHaveCount(1);
      await expect.soft(page.getByTestId('empty-state')).toBeHidden();
    });

    await test.step('3. add a second item and see the count read two more', async () => {
      await addItem(banana);
      await expect.soft(status).toHaveText(`Added "${banana}"`);
      await expect.soft(count).toHaveText(`Total: ${countInWords(start + 2)}`);
      await expect.soft(countValue).toHaveText(countInWords(start + 2));
      await expect.soft(listItems.filter({ hasText: banana })).toHaveCount(1);
    });

    await test.step('4. reload and see the count and both items held', async () => {
      await page.goto(`${baseUrl}/`);
      await expect(page.getByTestId('page-title')).toHaveText('Items');
      await expect(count).toHaveText(`Total: ${countInWords(start + 2)}`);
      await expect(countValue).toHaveText(countInWords(start + 2));
      const names = await listItems.allTextContents();
      expect(names.slice(-2)).toEqual([apple, banana]);
      await expect(page.getByTestId('empty-state')).toBeHidden();
      await expect(status).not.toHaveAttribute('data-state', 'error');
    });
  });
});
