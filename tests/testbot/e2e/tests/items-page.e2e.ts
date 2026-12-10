// Items page of e2e-frontend, against the running frontend and e2e-api (EWA-6 AC2, AC3).
import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API;
if (!apiUrl) throw new Error("SKYRAMP_TEST_SERVICE_URL_E2E_API is not set: the address of the e2e-api service");
if (!process.env.SKYRAMP_TEST_SERVICE_URL_UI) {
  throw new Error("SKYRAMP_TEST_SERVICE_URL_UI is not set: the address of the e2e-frontend pages");
}

const runId = `items-page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
let seq = 0;
const uniqueName = (label: string) => `${runId}-${label}-${++seq}`;

async function seedItem(request: APIRequestContext, name: string) {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return (await res.json()) as { id: string; name: string };
}

async function apiCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl}/api/items/count`);
  expect(res.status()).toBe(200);
  return (await res.json()).count as number;
}

async function openItemsPage(page: Page) {
  await page.goto("/");
  // The page clears the status once the list has loaded.
  await expect(page.getByTestId("status")).toHaveText("");
  await expect(page.getByTestId("item-count-value")).toHaveText(/^\d+$/);
}

const itemList = (page: Page) => page.getByTestId("item-list");
const entries = (page: Page) => itemList(page).getByTestId("item");
const entryNamed = (page: Page, name: string) => entries(page).filter({ hasText: name });

test.afterEach(async ({ request }) => {
  // Remove everything this run made, the ones the list may hide included (limit reads every item).
  const res = await request.get(`${apiUrl}/api/items?q=${encodeURIComponent(runId)}&limit=100`);
  for (const item of (await res.json()) as { id: string }[]) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
});

test("lists one entry per saved item, each by name, the last-created one included", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("a"), uniqueName("b"), uniqueName("c")];
  for (const name of names) await seedItem(request, name);
  const saved = await apiCount(request);

  await openItemsPage(page);
  for (const name of names) {
    await expect.soft(entryNamed(page, name)).toHaveCount(1);
    await expect.soft(entryNamed(page, name)).toHaveText(name);
  }
  await expect(entries(page)).toHaveCount(saved);
});

test("shows as many entries as the Total items count", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seedItem(request, uniqueName("x"));
  await seedItem(request, uniqueName("y"));

  await openItemsPage(page);
  const total = Number(await page.getByTestId("item-count-value").textContent());
  expect(total).toBeGreaterThanOrEqual(2);
  await expect(entries(page)).toHaveCount(total);
});

test("an item added with the New item form appears in the list without a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seedItem(request, uniqueName("existing"));
  await openItemsPage(page);
  const before = await entries(page).count();
  await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));

  const name = uniqueName("new");
  await page.getByTestId("item-name-input").fill(name);
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByTestId("add-item-submit").click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);

  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  await expect.soft(entryNamed(page, name)).toHaveText(name);
  await expect.soft(entries(page)).toHaveCount(before + 1);
  await expect.soft(page.getByTestId("item-name-input")).toHaveValue("");
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
});

test("journey: open the Items page and see every saved item", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("j1a"), uniqueName("j1b")];
  for (const name of names) await seedItem(request, name);
  const saved = await apiCount(request);

  await test.step("1. open the Items page after items were saved", async () => {
    await openItemsPage(page);
    await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(saved));
  });

  await test.step("2. read the list of items", async () => {
    for (const name of names) {
      await expect.soft(entryNamed(page, name)).toHaveText(name);
    }
    const total = Number(await page.getByTestId("item-count-value").textContent());
    await expect.soft(entries(page)).toHaveCount(total);
  });
});

test("journey: add an item with the New item form", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const existing = uniqueName("j2-existing");
  await seedItem(request, existing);
  await openItemsPage(page);
  await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));
  const name = uniqueName("j2-new");
  let before = 0;

  await test.step("1. type a new item name", async () => {
    await page.getByTestId("item-name-input").fill(name);
    await expect.soft(page.getByTestId("item-name-input")).toHaveValue(name);
    await expect.soft(entryNamed(page, existing)).toHaveText(existing);
    await expect.soft(entryNamed(page, name)).toHaveCount(0);
    before = await entries(page).count();
  });

  await test.step("2. click Add", async () => {
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await page.getByTestId("add-item-submit").click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name });
    await expect.soft(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect.soft(entryNamed(page, name)).toHaveText(name);
    await expect.soft(entries(page)).toHaveCount(before + 1);
    expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
  });
});
