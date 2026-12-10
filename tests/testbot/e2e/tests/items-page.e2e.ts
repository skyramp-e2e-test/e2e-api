// Items page (e2e-frontend) against the running e2e-api: EWA-6 AC2 and AC3.
// Drafted from a Skyramp walk of the add-item form, then extended.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { APIRequestContext, Page } from '@playwright/test';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set to the service address`);
  return value;
}

const uiUrl = requireEnv('SKYRAMP_TEST_SERVICE_URL_UI');
const apiUrl = requireEnv('SKYRAMP_TEST_SERVICE_URL_E2E_API');

const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
const created: string[] = [];

async function seedItem(request: APIRequestContext, name: string) {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  created.push(body.id);
  return body as { id: string; name: string };
}

async function removeItemsNamed(request: APIRequestContext, prefix: string) {
  const res = await request.get(`${apiUrl}/api/items?q=${encodeURIComponent(prefix)}&limit=100`);
  for (const item of (await res.json()) as { id: string; name: string }[]) {
    if (item.name.startsWith(prefix)) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId('status')).toHaveText('');
}

function itemEntry(page: Page, name: string) {
  return page.getByTestId('item-list').getByTestId('item').filter({ hasText: name });
}

async function addThroughForm(page: Page, name: string) {
  await page.getByTestId('item-name-input').fill(name);
  const posted = page.waitForResponse((r) => r.url().endsWith('/api/items') && r.request().method() === 'POST');
  await page.getByTestId('add-item-submit').click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
}

test.afterEach(async ({ request }) => {
  await removeItemsNamed(request, `tb-items-${runId}`);
  for (const id of created.splice(0)) await request.delete(`${apiUrl}/api/items/${id}`);
});

test('EWA-6 AC2: the Items page lists every saved item by name', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = ['one', 'two', 'three'].map((n) => `tb-items-${runId}-list-${n}`);
  const items = [];
  for (const name of names) items.push(await seedItem(request, name));

  await openItemsPage(page);
  for (const item of items) {
    const entry = itemEntry(page, item.name);
    await expect.soft(entry, `entry for ${item.name}`).toHaveCount(1);
    await expect.soft(entry).toHaveText(item.name);
    await expect.soft(entry).toHaveAttribute('data-item-id', item.id);
  }
  await expect.soft(page.getByTestId('empty-state')).toBeHidden();
  const count = (await (await request.get(`${apiUrl}/api/items/count`)).json()).count;
  await expect(page.getByTestId('item')).toHaveCount(count);
});

test('EWA-6 AC2: the number of entries equals the total the page shows', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seedItem(request, `tb-items-${runId}-total`);
  await openItemsPage(page);
  const total = page.getByTestId('item-count-value');
  await expect(total).toHaveText(/^\d+$/);
  const shown = Number(await total.textContent());
  await expect(page.getByTestId('item')).toHaveCount(shown);
});

test('EWA-6 AC3: an item added through the form appears without a reload', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seedItem(request, `tb-items-${runId}-before`);
  await openItemsPage(page);
  const entries = page.getByTestId('item');
  const before = await entries.count();
  const name = `tb-items-${runId}-added`;
  let navigations = 0;
  page.on('framenavigated', () => { navigations += 1; });

  await addThroughForm(page, name);

  await expect.soft(itemEntry(page, name)).toHaveCount(1);
  await expect.soft(itemEntry(page, name)).toHaveText(name);
  await expect.soft(entries).toHaveCount(before + 1);
  await expect(page.getByTestId('item-count-value')).toHaveText(String(before + 1));
  expect(navigations).toBe(0);
});

test('EWA-6 AC3: the first item added to an empty list appears without a reload', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const prefix = `tb-items-${runId}-first`;
  // Start from an empty list without wiping the shared app: show only this test's items,
  // as the API returns them (the API response itself is passed through, only filtered by name).
  await page.route('**/api/items', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const response = await route.fetch();
    const items = (await response.json()) as { name: string }[];
    await route.fulfill({ response, json: items.filter((i) => i.name.startsWith(prefix)) });
  });
  await page.route('**/api/items/count', (route) => route.fulfill({ json: { count: 0 } }));

  await openItemsPage(page);
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await expect(page.getByTestId('item')).toHaveCount(0);

  await addThroughForm(page, prefix);

  await expect.soft(page.getByTestId('empty-state')).toBeHidden();
  await expect(page.getByTestId('item')).toHaveCount(1);
  await expect(itemEntry(page, prefix)).toHaveText(prefix);
});

test('see every saved item and add a new one on the Items page', async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const seeded = [];
  let before = 0;

  await test.step('1. open the Items page with three items saved', async () => {
    for (const n of ['a', 'b', 'c']) seeded.push(await seedItem(request, `tb-items-${runId}-journey-${n}`));
    await openItemsPage(page);
    for (const item of seeded) {
      await expect.soft(itemEntry(page, item.name), `entry for ${item.name}`).toHaveText(item.name);
    }
    const total = page.getByTestId('item-count-value');
    await expect(total).toHaveText(/^\d+$/);
    before = Number(await total.textContent());
    await expect.soft(page.getByTestId('item')).toHaveCount(before);
  });

  const name = `tb-items-${runId}-journey-new`;
  await test.step('2. add a new item through the form', async () => {
    await addThroughForm(page, name);
    await expect.soft(itemEntry(page, name)).toHaveText(name);
    await expect.soft(page.getByTestId('item-count-value')).toHaveText(String(before + 1));
    await expect.soft(page.getByTestId('item')).toHaveCount(before + 1);
  });

  await test.step('outcome: every saved item, the new one included, is listed', async () => {
    for (const n of [...seeded.map((s) => s.name), name]) {
      await expect.soft(itemEntry(page, n), `entry for ${n}`).toHaveCount(1);
    }
    const shown = Number(await page.getByTestId('item-count-value').textContent());
    await expect(page.getByTestId('item')).toHaveCount(shown);
  });
});
