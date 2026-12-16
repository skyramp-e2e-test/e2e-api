// Item names longer than 100 characters are refused on the Items page; names up to 100 characters are added.
// Drafted from Skyramp walks of each case, then strengthened.
import type { APIRequestContext, Page } from '@playwright/test';
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from '@skyramp/skyramp';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set to the address of the app under test`);
  return value;
}

const uiUrl = requireEnv('SKYRAMP_TEST_SERVICE_URL_UI');
const apiUrl = requireEnv('SKYRAMP_TEST_SERVICE_URL_API');

const LENGTH_ERROR = 'Failed to add item: name must be at most 100 characters';
const TOO_LONG = 'x'.repeat(101);

// The tests read and change the shared item count, so they run one at a time.
test.describe.configure({ mode: 'serial' });

let runSeq = 0;
// A name unique to this run, padded to exactly `length` characters.
function uniqueName(prefix: string, length = 100): string {
  runSeq += 1;
  const base = `${prefix}-${Date.now().toString(36)}-${runSeq}-`;
  return base.padEnd(length, 'n');
}

const created: string[] = [];

async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const res = await request.get(`${apiUrl}/api/items`);
  const items: Array<{ id: string; name: string }> = await res.json();
  for (const item of items) {
    if (names.includes(item.name)) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, [...created, TOO_LONG]);
  created.length = 0;
});

async function openItemsPage(page: Page): Promise<{ listCount: number; totalCount: number }> {
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId('item-count')).toHaveAttribute('data-state', 'ok');
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', /^\d+$/);
  await expect(page.getByTestId('status')).toHaveText('');
  const listCount = Number(await page.getByTestId('item-list').getAttribute('data-count'));
  const totalCount = Number(await page.getByTestId('item-count').getAttribute('data-count'));
  return { listCount, totalCount };
}

function itemNamed(page: Page, name: string) {
  return page.getByTestId('item-list').getByTestId('item').filter({ hasText: name });
}

async function submitAndCheckRequest(page: Page, expectedName: string): Promise<void> {
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith('/api/items') && r.request().method() === 'POST',
  );
  await page.getByTestId('add-item-submit').click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name: expectedName });
}

async function expectRefusedTooLong(page: Page, before: { listCount: number; totalCount: number }) {
  await expect(page.getByTestId('status')).toHaveText(LENGTH_ERROR);
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'error');
  await expect(page.getByTestId('item-list')).toHaveAttribute('data-count', String(before.listCount));
  await expect(page.getByTestId('item-count')).toHaveAttribute('data-count', String(before.totalCount));
  await expect(page.getByTestId('item-name-input')).toHaveValue(TOO_LONG);
  await expect(page.getByTestId('add-item-submit')).toBeEnabled();
  await expect(itemNamed(page, TOO_LONG)).toHaveCount(0);
}

test('a name longer than 100 characters shows the length error and adds nothing', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const before = await openItemsPage(page);
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/api/items')) posts.push(r.url());
  });

  await page.getByTestId('item-name-input').fill(TOO_LONG);
  await page.getByTestId('add-item-submit').click();
  await expectRefusedTooLong(page, before);
  expect(posts).toEqual([]);

  await page.reload();
  await expect(page.getByTestId('item-count')).toHaveAttribute('data-state', 'ok');
  await expect(page.getByTestId('status')).toHaveText('');
  await expect(itemNamed(page, TOO_LONG)).toHaveCount(0);
});

test('a name of exactly 100 characters is added', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName('hundred');
  created.push(name);
  const before = await openItemsPage(page);

  await page.getByTestId('item-name-input').fill(name);
  await submitAndCheckRequest(page, name);

  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ok');
  await expect(itemNamed(page, name)).toHaveText(name);
  await expect(page.getByTestId('item-count')).toHaveAttribute('data-count', String(before.totalCount + 1));
  await expect(page.getByTestId('item-name-input')).toHaveValue('');
});

test('a 100-character name with surrounding spaces is added trimmed', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName('padded');
  created.push(name);
  await openItemsPage(page);

  await page.getByTestId('item-name-input').fill(`   ${name}   `);
  await submitAndCheckRequest(page, name);

  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ok');
  await expect(itemNamed(page, name)).toHaveText(name);
});

test('after the length error, a shorter name is added and replaces the error', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = `short-${Date.now().toString(36)}`;
  created.push(name);
  const before = await openItemsPage(page);

  await page.getByTestId('item-name-input').fill(TOO_LONG);
  await page.getByTestId('add-item-submit').click();
  await expectRefusedTooLong(page, before);

  await page.getByTestId('item-name-input').fill(name);
  await submitAndCheckRequest(page, name);

  await expect(page.getByTestId('status')).toHaveText(`Added "${name}"`);
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ok');
  await expect(itemNamed(page, name)).toHaveText(name);
  await expect(page.getByTestId('item-count')).toHaveAttribute('data-count', String(before.totalCount + 1));
});

test('journey: a too-long name is refused, then 100-character names are added and kept', async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const hundred = uniqueName('journey');
  const padded = uniqueName('journeypad');
  created.push(hundred, padded);
  let before = { listCount: 0, totalCount: 0 };

  await test.step('1. open the Items page', async () => {
    before = await openItemsPage(page);
    await expect(page.getByTestId('item-count')).toContainText(`Total items: ${before.totalCount}`);
  });

  await test.step('2. type a 101-character name and click Add', async () => {
    await page.getByTestId('item-name-input').fill(TOO_LONG);
    await page.getByTestId('add-item-submit').click();
    await expectRefusedTooLong(page, before);
  });

  await test.step('3. replace it with a 100-character name and click Add', async () => {
    await page.getByTestId('item-name-input').fill(hundred);
    await submitAndCheckRequest(page, hundred);
    await expect(page.getByTestId('status')).toHaveText(`Added "${hundred}"`);
    await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ok');
    await expect(itemNamed(page, hundred)).toHaveText(hundred);
    await expect(page.getByTestId('item-count')).toHaveAttribute('data-count', String(before.totalCount + 1));
    await expect(page.getByTestId('item-name-input')).toHaveValue('');
  });

  await test.step('4. add a 100-character name with three spaces each side', async () => {
    await page.getByTestId('item-name-input').fill(`   ${padded}   `);
    await submitAndCheckRequest(page, padded);
    await expect(page.getByTestId('status')).toHaveText(`Added "${padded}"`);
    await expect(itemNamed(page, padded)).toHaveText(padded);
  });

  await test.step('5. reload the page', async () => {
    await page.reload();
    await expect(page.getByTestId('item-count')).toHaveAttribute('data-state', 'ok');
    await expect(page.getByTestId('status')).toHaveText('');
    await expect.soft(itemNamed(page, hundred)).toHaveText(hundred);
    await expect.soft(itemNamed(page, padded)).toHaveText(padded);
    await expect.soft(itemNamed(page, TOO_LONG)).toHaveCount(0);
    await expect.soft(page.getByTestId('item-count')).toHaveAttribute('data-count', String(before.totalCount + 2));
  });
});
