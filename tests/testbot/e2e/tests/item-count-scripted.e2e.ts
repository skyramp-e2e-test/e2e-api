import { test, expect, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { Page } from '@playwright/test';

const baseUrl =
  process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || 'http://localhost:8080';

test.describe('item count in words with a scripted count answer', () => {
  const openWithCount = async (rawPage: Page, answer: unknown) => {
    const page: Page = newSkyrampPlaywrightPage(rawPage);
    await page.route('**/api/items/count', (route) => route.fulfill({ json: answer }));
    await page.goto(`${baseUrl}/`);
    return page;
  };

  test('a count of 1234 reads with a thousands separator', async ({ page: rawPage }) => {
    const page = await openWithCount(rawPage, { count: 1234 });
    await expect(page.getByTestId('item-count')).toHaveText('Total: 1,234 items');
    await expect(page.getByTestId('item-count-value')).toHaveText('1,234 items');
  });

  test('a negative count reads "unavailable"', async ({ page: rawPage }) => {
    const page = await openWithCount(rawPage, { count: -1 });
    await expect(page.getByTestId('item-count-value')).toHaveText('unavailable');
  });

  test('a count that is not a whole number reads "unavailable"', async ({ page: rawPage }) => {
    const page = await openWithCount(rawPage, { count: 2.5 });
    await expect(page.getByTestId('item-count-value')).toHaveText('unavailable');
  });
});
