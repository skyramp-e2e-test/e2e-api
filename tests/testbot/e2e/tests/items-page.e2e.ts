// Home page (e2e-frontend) browser tests for EWA-6 AC2 and AC3.
// Recorded with the Skyramp walk helper, then extended with list and count checks.
import { test, checkRequestPayload, expect, getBaseUrl, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { APIRequestContext, Page } from '@playwright/test';

const pageTimeout = 15000;
const baseUrl = getBaseUrl('SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND', 'http://localhost:8080');
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || 'http://localhost:3000';

test.use({ viewport: { width: 1280, height: 900 } });

const created: string[] = [];

async function saveItem(request: APIRequestContext, name: string): Promise<string> {
  const res = await request.post(`${baseUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.name).toBe(name);
  created.push(body.id);
  return body.id;
}

async function openItemsPage(page: Page) {
  await page.goto(`${baseUrl}/`);
  // The list has loaded when the status leaves "Loading…" without an error.
  await expect(page.getByTestId('status')).toHaveText('');
  await expect(page.getByTestId('item-count-value')).toHaveText(/^\d+$/);
}

const itemEntry = (page: Page, name: string) =>
  page.getByTestId('item-list').getByTestId('item').filter({ hasText: new RegExp(`^${name}$`) });

test.afterEach(async ({ request }) => {
  const all = [...(await (await request.get(`${apiUrl}/api/items`)).json()),
    ...(await (await request.get(`${apiUrl}/api/items?limit=100`)).json())];
  for (const item of all) if (String(item.name).startsWith('ewa6-')) created.push(item.id);
  for (const id of new Set(created.splice(0))) await request.delete(`${apiUrl}/api/items/${id}`);
});

test('home page lists the three records saved through the API and matches the total', async ({ page, request }) => {
  page.setDefaultTimeout(pageTimeout);
  page = newSkyrampPlaywrightPage(page);
  const ts = Date.now();
  const names = [1, 2, 3].map((n) => `ewa6-ac2-${ts}-${n}`);
  for (const name of names) await saveItem(request, name);

  await openItemsPage(page);
  for (const name of names) await expect.soft(itemEntry(page, name)).toHaveCount(1);
  await expect.soft(itemEntry(page, names[2])).toBeVisible();
  const total = await page.getByTestId('item-count-value').textContent();
  await expect(page.getByTestId('item-list').getByTestId('item')).toHaveCount(Number(total));
});

test('submitting the add form puts the typed record into the list in place', async ({ page }) => {
  page.setDefaultTimeout(pageTimeout);
  page = newSkyrampPlaywrightPage(page);
  const name = `ewa6-ac3-${Date.now()}`;

  await openItemsPage(page);
  const entries = page.getByTestId('item-list').getByTestId('item');
  const before = await entries.allTextContents();
  const url = page.url();
  await page.evaluate(() => { (window as any).__noReload = true; });

  await page.getByTestId('item-name-input').fill(name);
  const responsePromise = page.waitForResponse((r) => r.url().endsWith('/api/items') && r.request().method() === 'POST');
  await page.getByTestId('add-item-submit').click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  created.push((await response.json()).id);
  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);

  expect(page.url()).toBe(url);
  expect(await page.evaluate(() => (window as any).__noReload)).toBe(true);
  await expect.soft(itemEntry(page, name)).toBeVisible();
  await expect.soft(entries).toHaveCount(before.length + 1);
  for (const prev of before) await expect.soft(entries.filter({ hasText: new RegExp(`^${prev}$`) })).not.toHaveCount(0);
});

test('journey: view saved records on the home page, then add one through the form', async ({ page, request }) => {
  page.setDefaultTimeout(pageTimeout);
  page = newSkyrampPlaywrightPage(page);
  const ts = Date.now();
  const names = [1, 2, 3].map((n) => `ewa6-j1-${ts}-${n}`);
  const added = `ewa6-j1-${ts}-new`;
  const entries = page.getByTestId('item-list').getByTestId('item');
  let before: string[] = [];

  await test.step('1. open the home page after saving three records via the API', async () => {
    for (const name of names) await saveItem(request, name);
    await openItemsPage(page);
    for (const name of names) await expect.soft(itemEntry(page, name)).toHaveCount(1);
    const total = await page.getByTestId('item-count-value').textContent();
    await expect.soft(entries).toHaveCount(Number(total));
    before = await entries.allTextContents();
  });

  await test.step('2. submit the add form and check the list in place', async () => {
    const url = page.url();
    await page.evaluate(() => { (window as any).__noReload = true; });
    await page.getByTestId('item-name-input').fill(added);
    const responsePromise = page.waitForResponse((r) => r.url().endsWith('/api/items') && r.request().method() === 'POST');
    await page.getByTestId('add-item-submit').click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name: added });
    created.push((await response.json()).id);
    await expect(page.getByTestId('status')).toHaveText(`Added "${added}"`);
    expect(page.url()).toBe(url);
    expect(await page.evaluate(() => (window as any).__noReload)).toBe(true);
    await expect.soft(itemEntry(page, added)).toBeVisible();
    await expect.soft(entries).toHaveCount(before.length + 1);
    for (const name of names) await expect.soft(itemEntry(page, name)).toHaveCount(1);
  });
});
