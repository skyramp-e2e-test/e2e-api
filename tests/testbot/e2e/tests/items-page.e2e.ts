// Items page (e2e-frontend) against the items API: EWA-6 AC2 and AC3.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { APIRequestContext, Page } from '@playwright/test';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must give the address of the app under test`);
  return value;
}

const uiUrl = required('SKYRAMP_TEST_SERVICE_URL_UI');
const apiUrl = required('SKYRAMP_TEST_SERVICE_URL_E2E_API');

// Some tests empty the shared store; the package's config is not fullyParallel, so this file's tests run in order.

const created: string[] = [];
const unique = (label: string) => `${label} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function seed(request: APIRequestContext, name: string) {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  created.push(body.id);
  return body;
}

// The ?limit path returns the first N items, untouched by the change, so every item is reachable through it.
async function emptyStore(request: APIRequestContext) {
  for (let i = 0; i < 50; i += 1) {
    const count = (await (await request.get(`${apiUrl}/api/items/count`)).json()).count;
    if (count === 0) return;
    const items = await (await request.get(`${apiUrl}/api/items?limit=100`)).json();
    for (const item of items) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
  expect((await (await request.get(`${apiUrl}/api/items/count`)).json()).count).toBe(0);
}

async function deleteByName(request: APIRequestContext, name: string) {
  const items = await (await request.get(`${apiUrl}/api/items?limit=100&q=${encodeURIComponent(name)}`)).json();
  for (const item of items) if (item.name === name) await request.delete(`${apiUrl}/api/items/${item.id}`);
}

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId('status')).toHaveText('');
  await expect(page.getByTestId('item-count-value')).toHaveText(/^\d+$/);
}

const entry = (page: Page, name: string) =>
  page.getByTestId('item-list').getByTestId('item').filter({ hasText: name });

async function addThroughForm(page: Page, name: string) {
  await page.evaluate(() => { (window as unknown as { __noReload: boolean }).__noReload = true; });
  await page.getByPlaceholder('Item name').fill(name);
  const posted = page.waitForResponse((r) => r.url().includes('/api/items') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Add' }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
}

const stillSamePage = (page: Page) =>
  page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload === true);

test.afterEach(async ({ request }) => {
  for (const id of created.splice(0)) await request.delete(`${apiUrl}/api/items/${id}`);
});

test('the Items page lists every saved item by name, the newest included, and as many as Total items', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [unique('First'), unique('Second'), unique('Third')];
  for (const name of names) await seed(request, name);

  await openItemsPage(page);
  for (const name of names) {
    await expect(entry(page, name)).toHaveCount(1);
    await expect(entry(page, name)).toHaveText(name);
  }
  const total = Number(await page.getByTestId('item-count-value').textContent());
  await expect(page.getByTestId('item-list').getByTestId('item')).toHaveCount(total);
});

test('with exactly one saved item the Items page shows that entry, not the empty state', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  const name = unique('Only');
  await seed(request, name);

  await openItemsPage(page);
  await expect(page.getByTestId('item-count-value')).toHaveText('1');
  await expect(page.getByTestId('item-list').getByTestId('item')).toHaveCount(1);
  await expect(entry(page, name)).toHaveText(name);
  await expect(page.getByTestId('empty-state')).toBeHidden();
});

test('an item added through the form appears in the list without a reload', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seed(request, unique('Existing'));
  const name = unique('Added');
  try {
    await openItemsPage(page);
    await addThroughForm(page, name);
    await expect(entry(page, name)).toHaveCount(1);
    await expect(entry(page, name)).toHaveText(name);
    await expect(page.getByTestId('item-name-input')).toHaveValue('');
    expect(await stillSamePage(page)).toBe(true);
  } finally {
    await deleteByName(request, name);
  }
});

test('adding the first item to an empty list shows it without a reload', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  const name = unique('First added');
  try {
    await page.goto(`${uiUrl}/`);
    await expect(page.getByTestId('empty-state')).toBeVisible();
    await expect(page.getByTestId('empty-state')).toHaveText('No items yet.');
    await addThroughForm(page, name);
    await expect(page.getByTestId('empty-state')).toBeHidden();
    await expect(page.getByTestId('item-list').getByTestId('item')).toHaveCount(1);
    await expect(entry(page, name)).toHaveText(name);
    expect(await stillSamePage(page)).toBe(true);
  } finally {
    await deleteByName(request, name);
  }
});

test('a user sees every item on the Items page and adds a new one', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [unique('Journey A'), unique('Journey B'), unique('Journey C')];
  for (const name of names) await seed(request, name);
  const added = unique('Journey new');
  try {
    await test.step('1. open the Items page with items saved', async () => {
      await openItemsPage(page);
      for (const name of names) await expect.soft(entry(page, name)).toHaveText(name);
      const total = Number(await page.getByTestId('item-count-value').textContent());
      await expect.soft(page.getByTestId('item-list').getByTestId('item')).toHaveCount(total);
    });
    await test.step('2. add a new item through the form', async () => {
      await addThroughForm(page, added);
      await expect.soft(entry(page, added)).toHaveText(added);
      expect.soft(await stillSamePage(page)).toBe(true);
    });
    await test.step('3. the total matches the list, the new item included', async () => {
      for (const name of [...names, added]) await expect.soft(entry(page, name)).toHaveText(name);
      const total = Number(await page.getByTestId('item-count-value').textContent());
      await expect.soft(page.getByTestId('item-list').getByTestId('item')).toHaveCount(total);
    });
  } finally {
    await deleteByName(request, added);
  }
});
