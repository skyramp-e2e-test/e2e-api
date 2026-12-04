// Item list labels in e2e-frontend (public/app.js itemLabel): trimmed labels, and adding an item through the form.
import { test, expect, getBaseUrl, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { Page, Route } from '@playwright/test';
import { addThroughForm, deleteItemsNamed } from '../support/items';

const baseUrl = getBaseUrl('SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND', 'http://localhost:8080');

/** Answers GET /api/items with `items`; every other request (the count, a POST) goes to the real app. */
async function stubItemList(page: Page, items: unknown[]) {
  await page.route('**/api/items', async (route: Route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(items) });
  });
}

function row(page: Page, index: number) {
  return page.locator(`[data-testid="item"][data-index="${index}"]`);
}

test('plain string items are shown trimmed with inner spaces kept', async ({ page }) => {
  await stubItemList(page, ['  apple  ', '\tred pear\n']);
  page = newSkyrampPlaywrightPage(page);
  await page.goto(`${baseUrl}/`);
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', '2');
  await expect(row(page, 0)).toHaveJSProperty('textContent', 'apple');
  await expect(row(page, 1)).toHaveJSProperty('textContent', 'red pear');
});

test('a whitespace-only string item is shown as an empty label and still counted', async ({ page }) => {
  await stubItemList(page, ['   ', 'kiwi']);
  page = newSkyrampPlaywrightPage(page);
  await page.goto(`${baseUrl}/`);
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', '2');
  await expect(row(page, 0)).toHaveJSProperty('textContent', '');
  await expect(row(page, 1)).toHaveJSProperty('textContent', 'kiwi');
  await expect(page.getByTestId('empty-state')).toBeHidden();
});

test('non-string primitive items are shown as their string form', async ({ page }) => {
  await stubItemList(page, [42, true]);
  page = newSkyrampPlaywrightPage(page);
  await page.goto(`${baseUrl}/`);
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', '2');
  await expect(row(page, 0)).toHaveJSProperty('textContent', '42');
  await expect(row(page, 1)).toHaveJSProperty('textContent', 'true');
});

test('object items labelled by name or title are shown trimmed', async ({ page }) => {
  await stubItemList(page, [{ id: 'a', name: '  Plum  ' }, { id: 'b', title: '  Lime ' }]);
  page = newSkyrampPlaywrightPage(page);
  await page.goto(`${baseUrl}/`);
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', '2');
  await expect(page.locator('[data-item-id="a"]')).toHaveJSProperty('textContent', 'Plum');
  await expect(page.locator('[data-item-id="b"]')).toHaveJSProperty('textContent', 'Lime');
});

test('an item added through the form is listed by its trimmed name with its id', async ({ page, request }) => {
  const name = `Pear R3 ${Date.now()}`;
  page = newSkyrampPlaywrightPage(page);
  try {
    await page.goto(`${baseUrl}/`);
    const count = page.getByTestId('item-count');
    await expect(count).toHaveAttribute('data-state', 'ok');
    const before = Number(await count.getAttribute('data-count'));
    const id = await addThroughForm(page, `  ${name}  `, name);
    await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
    const added = page.locator(`[data-testid="item"][data-item-id="${id}"]`);
    await expect(added).toHaveJSProperty('textContent', name);
    await expect(count).toHaveAttribute('data-count', String(before + 1));
  } finally {
    await deleteItemsNamed(request, name);
  }
});
