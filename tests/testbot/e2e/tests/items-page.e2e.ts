// Browser tests of the e2e-frontend Items page against the running e2e-api (EWA-6 AC2, AC3).
import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const uiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";
const PREFIX = "TB items-page";

// Some cases empty the shared store: the tests of this file run in order in one worker (no fullyParallel).

type Item = { id: string; name: string };

const uniqueName = (label: string) =>
  `${PREFIX} ${label} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function createItem(request: APIRequestContext, name: string): Promise<Item> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return res.json();
}

async function countItems(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl}/api/items/count`);
  expect(res.status()).toBe(200);
  return (await res.json()).count;
}

// Deletes every item, reading ids with ?limit=100 so the list returns each page in full.
async function emptyStore(request: APIRequestContext) {
  for (let pass = 0; pass < 50 && (await countItems(request)) > 0; pass += 1) {
    const items: Item[] = await (await request.get(`${apiUrl}/api/items?limit=100`)).json();
    for (const item of items) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
  expect(await countItems(request)).toBe(0);
}

// Removes the items this file made, found by their name prefix.
async function removeOwnItems(request: APIRequestContext) {
  for (let pass = 0; pass < 50; pass += 1) {
    const res = await request.get(`${apiUrl}/api/items?q=${encodeURIComponent(PREFIX)}&limit=100`);
    const mine = ((await res.json()) as Item[]).filter((i) => i.name.startsWith(PREFIX));
    if (mine.length === 0) return;
    for (const item of mine) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("page-title")).toHaveText("Items");
  await expect(page.getByTestId("status")).toHaveText("");
  await expect(page.getByTestId("item-count-value")).toHaveText(/^\d+$/);
}

const entries = (page: Page) => page.getByTestId("item-list").getByTestId("item");
const entryNamed = (page: Page, name: string) => entries(page).filter({ hasText: name });

async function addThroughForm(page: Page, name: string) {
  await page.getByTestId("item-name-input").fill(name);
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
  );
  await page.getByTestId("add-item-submit").click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
}

test.afterEach(async ({ request }) => {
  await removeOwnItems(request);
});

test("lists every saved item once by name, including the newest", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("first"), uniqueName("second"), uniqueName("newest")];
  for (const name of names) await createItem(request, name);
  await openItemsPage(page);
  for (const name of names) {
    await expect(entryNamed(page, name)).toHaveCount(1);
    await expect(entryNamed(page, name)).toHaveText(name);
  }
  const total = await countItems(request);
  await expect(entries(page)).toHaveCount(total);
});

test("shows the one saved item and not the empty state", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  const name = uniqueName("solo");
  await createItem(request, name);
  await openItemsPage(page);
  await expect(page.getByTestId("item-count-value")).toHaveText("1");
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page)).toHaveText([name]);
  await expect(page.getByTestId("empty-state")).toBeHidden();
});

test("shows as many entries as the Total items value", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await createItem(request, uniqueName("total-a"));
  await createItem(request, uniqueName("total-b"));
  await openItemsPage(page);
  const total = Number(await page.getByTestId("item-count-value").textContent());
  expect(total).toBeGreaterThanOrEqual(2);
  await expect(entries(page)).toHaveCount(total);
});

test("an item added through the form appears without a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await createItem(request, uniqueName("existing"));
  await openItemsPage(page);
  const before = await entries(page).count();
  await page.evaluate(() => {
    (window as unknown as { __noReload: number }).__noReload = 1;
  });
  const name = uniqueName("added");
  await addThroughForm(page, name);
  await expect(entryNamed(page, name)).toHaveCount(1);
  await expect(entryNamed(page, name)).toBeVisible();
  await expect(entries(page)).toHaveCount(before + 1);
  expect(await page.evaluate(() => (window as unknown as { __noReload?: number }).__noReload)).toBe(1);
});

test("adding the first item to an empty list shows it and hides the empty state", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  await openItemsPage(page);
  await expect(page.getByTestId("empty-state")).toBeVisible();
  await expect(page.getByTestId("empty-state")).toHaveText("No items yet.");
  await page.evaluate(() => {
    (window as unknown as { __noReload: number }).__noReload = 1;
  });
  const name = uniqueName("first-added");
  await addThroughForm(page, name);
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page)).toHaveText([name]);
  await expect(page.getByTestId("empty-state")).toBeHidden();
  expect(await page.evaluate(() => (window as unknown as { __noReload?: number }).__noReload)).toBe(1);
});

test("journey: add items through the form on an empty Items page", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  const first = uniqueName("journey-1");
  const second = uniqueName("journey-2");

  await test.step("1. open the Items page with no items", async () => {
    await openItemsPage(page);
    await expect.soft(page.getByTestId("empty-state")).toHaveText("No items yet.");
    await expect.soft(page.getByTestId("empty-state")).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { __noReload: number }).__noReload = 1;
    });
  });

  await test.step("2. add a first item through the form", async () => {
    await addThroughForm(page, first);
    await expect.soft(entryNamed(page, first)).toHaveCount(1);
    await expect.soft(page.getByTestId("empty-state")).toBeHidden();
    expect.soft(await page.evaluate(() => (window as unknown as { __noReload?: number }).__noReload)).toBe(1);
  });

  await test.step("3. add a second item; both are listed and totals agree", async () => {
    await addThroughForm(page, second);
    await expect.soft(entryNamed(page, first)).toHaveCount(1);
    await expect.soft(entryNamed(page, second)).toHaveCount(1);
    await expect.soft(entries(page)).toHaveCount(2);
    await expect.soft(page.getByTestId("item-count-value")).toHaveText("2");
  });
});

test("journey: see every item on the Items page", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("seen-1"), uniqueName("seen-2"), uniqueName("seen-3")];
  for (const name of names) await createItem(request, name);

  await test.step("1. open the Items page", async () => {
    await openItemsPage(page);
    await expect.soft(page.getByTestId("status")).not.toHaveClass(/error/);
  });

  await test.step("2. read the list", async () => {
    for (const name of names) await expect.soft(entryNamed(page, name)).toHaveCount(1);
    const total = Number(await page.getByTestId("item-count-value").textContent());
    await expect.soft(entries(page)).toHaveCount(total);
  });
});
