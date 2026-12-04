// User journeys through the e2e-frontend item list, against the real e2e-api (no network stubs).
import { test, expect, getBaseUrl, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import { addThroughForm, apiUrl, deleteItemsNamed } from '../support/items';

const baseUrl = getBaseUrl('SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND', 'http://localhost:8080');

test('user opens the list of padded labels and sees each one trimmed', async ({ page, request }) => {
  const name = `Plum J1 ${Date.now()}`;
  const res = await request.post(`${apiUrl}/api/items`, { data: { name: `  ${name}  ` } });
  expect(res.status()).toBe(201);
  const id = String(((await res.json()) as { id: string }).id);
  page = newSkyrampPlaywrightPage(page);
  try {
    await test.step('1. open / and see the list with no error', async () => {
      await page.goto(`${baseUrl}/`);
      await expect.soft(page.getByTestId('status')).toHaveAttribute('data-state', 'ok');
    });
    await test.step('2. read the row label', async () => {
      await expect.soft(page.locator(`[data-testid="item"][data-item-id="${id}"]`)).toHaveJSProperty('textContent', name);
    });
  } finally {
    await deleteItemsNamed(request, name);
  }
});

test('user adds an item with a padded name and sees it listed', async ({ page, request }) => {
  const name = `Pear J2 ${Date.now()}`;
  page = newSkyrampPlaywrightPage(page);
  const count = page.getByTestId('item-count');
  let before = 0;
  let id = '';
  try {
    await test.step('1. open / and note Total items', async () => {
      await page.goto(`${baseUrl}/`);
      await expect(count).toHaveAttribute('data-state', 'ok');
      before = Number(await count.getAttribute('data-count'));
    });
    await test.step('2. type a padded name and click Add', async () => {
      id = await addThroughForm(page, `  ${name}  `, name);
      await expect.soft(page.getByTestId('status')).toHaveText(`Added "${name}"`);
    });
    await test.step('3. see the new row and the total one higher', async () => {
      await expect.soft(page.locator(`[data-testid="item"][data-item-id="${id}"]`)).toHaveJSProperty('textContent', name);
      await expect.soft(count).toHaveAttribute('data-count', String(before + 1));
    });
  } finally {
    await deleteItemsNamed(request, name);
  }
});
