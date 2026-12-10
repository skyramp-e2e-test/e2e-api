// Items page (e2e-frontend) against the real e2e-api: every saved item is listed
// by name (EWA-6 AC2), and an item added through the form shows without a reload (EWA-6 AC3).
import type { APIRequestContext, Page } from "@playwright/test";
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must give the address of the app under test`);
  return value.replace(/\/$/, "");
}

const uiUrl = requireEnv("SKYRAMP_TEST_SERVICE_URL_UI");
const apiUrl = requireEnv("SKYRAMP_TEST_SERVICE_URL_E2E_API");

// Every name these tests create starts with this prefix, so .skyramp/cleanup can find them.
const PREFIX = "tb-items-";
const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
const uniqueName = (label: string) => `${PREFIX}${label}-${runId}`;

// Two tests empty the store, so the tests of this file run in order, one at a time (each still runs after another fails).
test.describe.configure({ mode: "default" });

const created: string[] = [];

async function seedItem(request: APIRequestContext, name: string) {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  const item = await res.json();
  created.push(item.id);
  return item;
}

async function apiCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl}/api/items/count`);
  expect(res.status()).toBe(200);
  return (await res.json()).count;
}

async function emptyStore(request: APIRequestContext) {
  for (let round = 0; round < 50 && (await apiCount(request)) > 0; round += 1) {
    const items = await (await request.get(`${apiUrl}/api/items?limit=100`)).json();
    for (const item of items) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
  expect(await apiCount(request)).toBe(0);
}

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  // Loading is done once the status line is empty again.
  await expect(page.getByTestId("status")).toHaveText("");
}

const entries = (page: Page) => page.getByTestId("item-list").getByTestId("item");
const entryNamed = (page: Page, name: string) => entries(page).filter({ hasText: new RegExp(`^${name}$`) });

async function addThroughForm(page: Page, name: string) {
  await page.getByTestId("item-name-input").fill(name);
  const posted = page.waitForResponse(
    (res) => res.url().endsWith("/api/items") && res.request().method() === "POST",
  );
  await page.getByTestId("add-item-submit").click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  created.push((await response.json()).id);
}

test.afterEach(async ({ request }) => {
  while (created.length) {
    await request.delete(`${apiUrl}/api/items/${created.pop()}`);
  }
});

test("lists every saved item by name, the last-created one included", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("A"), uniqueName("B"), uniqueName("C")];
  for (const name of names) await seedItem(request, name);

  await openItemsPage(page);
  const count = await apiCount(request);
  for (const name of names) {
    await expect.soft(entryNamed(page, name), `entry for ${name}`).toHaveCount(1);
  }
  await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(count));
  await expect(entries(page)).toHaveCount(count);
});

test("shows the one saved item and not the empty state", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  const name = uniqueName("Only");
  await seedItem(request, name);

  await openItemsPage(page);
  await expect.soft(page.getByTestId("item-count-value")).toHaveText("1");
  await expect.soft(page.getByTestId("empty-state")).toBeHidden();
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page)).toHaveText([name]);
});

test("shows an item added through the form without a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seedItem(request, uniqueName("Existing"));
  await openItemsPage(page);
  const before = await entries(page).count();
  const url = page.url();
  await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));

  const name = uniqueName("New");
  await addThroughForm(page, name);

  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  expect(page.url()).toBe(url);
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
  await expect.soft(entryNamed(page, name)).toHaveCount(1);
  await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(await apiCount(request)));
  await expect(entries(page)).toHaveCount(before + 1);
  await expect(entries(page)).toHaveCount(await apiCount(request));
});

test("shows the first item added to an empty list without a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  await openItemsPage(page);
  await expect(page.getByTestId("empty-state")).toBeVisible();
  await expect(page.getByTestId("empty-state")).toHaveText("No items yet.");
  await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));

  const name = uniqueName("First");
  await addThroughForm(page, name);

  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
  await expect.soft(page.getByTestId("empty-state")).toBeHidden();
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page)).toHaveText([name]);
});

test("user sees every item on the Items page and adds a new one", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("J1-A"), uniqueName("J1-B"), uniqueName("J1-C")];
  for (const name of names) await seedItem(request, name);

  await test.step("1. open the Items page with items saved", async () => {
    await openItemsPage(page);
    for (const name of names) {
      await expect.soft(entryNamed(page, name), `entry for ${name}`).toHaveCount(1);
    }
    const count = await apiCount(request);
    await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(count));
    await expect.soft(entries(page)).toHaveCount(count);
  });

  await test.step("2. add a new item through the form", async () => {
    const before = await entries(page).count();
    const url = page.url();
    const name = uniqueName("J1-New");
    await addThroughForm(page, name);
    await expect.soft(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    expect.soft(page.url()).toBe(url);
    await expect.soft(entryNamed(page, name), `entry for ${name}`).toHaveCount(1);
    await expect.soft(entries(page)).toHaveCount(before + 1);
    await expect.soft(entries(page)).toHaveCount(await apiCount(request));
  });
});
