// Items page (e2e-frontend) against the e2e-api backend: EWA-6 AC2 and AC3.
import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { checkRequestPayload, newSkyrampPlaywrightPage } from '@skyramp/skyramp';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value.replace(/\/+$/, '');
}

const uiUrl = requireEnv('SKYRAMP_TEST_SERVICE_URL_UI');
const apiUrl = requireEnv('SKYRAMP_TEST_SERVICE_URL_E2E_API');

// Every item these tests create starts with this prefix, so a leftover can be found and removed.
const uniqueName = (label: string) =>
  `items-page-e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

let createdNames: string[] = [];

async function seedItem(request: APIRequestContext, name: string): Promise<number> {
  createdNames.push(name);
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return (await res.json()).id;
}

test.afterEach(async ({ request }) => {
  for (const name of createdNames) {
    const res = await request.get(`${apiUrl}/api/items?q=${encodeURIComponent(name)}&limit=100`);
    for (const item of await res.json()) {
      if (item.name === name) await request.delete(`${apiUrl}/api/items/${item.id}`);
    }
  }
  createdNames = [];
});

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId('status')).toHaveText('');
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', /^\d+$/);
  await expect(page.getByTestId('item-count')).toHaveAttribute('data-count', /^\d+$/);
}

async function expectListMatchesTotal(page: Page) {
  const total = await page.getByTestId('item-count').getAttribute('data-count');
  await expect(page.getByTestId('item-list').getByTestId('item')).toHaveCount(Number(total));
}

async function addItemThroughForm(page: Page, name: string) {
  createdNames.push(name);
  await page.getByTestId('item-name-input').fill(name);
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith('/api/items') && r.request().method() === 'POST',
  );
  await page.getByTestId('add-item-submit').click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
}

test('lists one entry per saved item, the newest included', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const first = uniqueName('list-1');
  const second = uniqueName('list-2');
  await seedItem(request, first);
  const secondId = await seedItem(request, second);

  await openItemsPage(page);

  const items = page.getByTestId('item-list').getByTestId('item');
  await expect(items.filter({ hasText: first })).toHaveCount(1);
  await expect(items.filter({ hasText: second })).toHaveCount(1);
  await expect(page.locator(`[data-testid="item"][data-item-id="${secondId}"]`)).toHaveText(second);
  await expectListMatchesTotal(page);
});

test('shows an item added with the form without a reload', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  await openItemsPage(page);
  const before = Number(await page.getByTestId('item-list').getAttribute('data-count'));
  const name = uniqueName('add');

  await addItemThroughForm(page, name);

  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
  const items = page.getByTestId('item-list').getByTestId('item');
  await expect(items.filter({ hasText: name })).toHaveCount(1);
  await expect(items.filter({ hasText: name })).toHaveText(name);
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', String(before + 1));
  await expectListMatchesTotal(page);
});

test('user sees every item and adds a new one on the Items page', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const seeded = uniqueName('journey-seed');
  await seedItem(request, seeded);
  const added = uniqueName('journey-add');
  const items = page.getByTestId('item-list').getByTestId('item');

  await test.step('1. open the Items page and see every saved item', async () => {
    await openItemsPage(page);
    await expect.soft(items.filter({ hasText: seeded })).toHaveCount(1);
    const total = await page.getByTestId('item-count').getAttribute('data-count');
    await expect.soft(items).toHaveCount(Number(total));
  });

  await test.step('2. add a new item with the form', async () => {
    await addItemThroughForm(page, added);
    await expect(page.getByTestId('status')).toHaveText(`Added "${added}"`);
    await expect.soft(items.filter({ hasText: added })).toHaveCount(1);
    await expect.soft(items.filter({ hasText: seeded })).toHaveCount(1);
    const total = await page.getByTestId('item-count').getAttribute('data-count');
    await expect.soft(items).toHaveCount(Number(total));
  });
});
