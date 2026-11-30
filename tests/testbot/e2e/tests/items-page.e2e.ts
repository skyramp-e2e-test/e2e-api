// Items page (e2e-frontend) against the items API: EWA-6 AC2 and AC3.
// Drafted with the Skyramp walk helper, then strengthened.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";

const pageTimeout = 15000;
const baseUrl =
  process.env.SKYRAMP_TEST_SERVICE_URL_UI ||
  process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND ||
  "http://localhost:8080";
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

// Every item these tests make starts with this prefix, so cleanup finds them.
const PREFIX = "tbitems-";
const run = `${PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

async function createItemViaApi(name: string) {
  const res = await fetch(`${apiUrl}/api/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  expect(res.status).toBe(201);
  return res.json();
}

async function deleteRunItems() {
  // ?limit keeps the request off the no-limit path the change altered.
  const res = await fetch(`${apiUrl}/api/items?q=${encodeURIComponent(run)}&limit=100`);
  const items = (await res.json()) as { id: string }[];
  for (const item of items) {
    await fetch(`${apiUrl}/api/items/${item.id}`, { method: "DELETE" });
  }
}

async function openItemsPage(page: Page) {
  page.setDefaultTimeout(pageTimeout);
  await page.goto(`${baseUrl}/`);
  // render() sets data-count on the list; loadCount() sets data-state on the total.
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", /^\d+$/);
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
  await expect(page.getByTestId("status")).toHaveText("");
}

async function itemTexts(page: Page) {
  return page.getByTestId("item-list").getByTestId("item").allTextContents();
}

function entry(page: Page, name: string) {
  return page.getByTestId("item-list").getByTestId("item").filter({ hasText: new RegExp(`^${name}$`) });
}

async function addThroughForm(page: Page, name: string) {
  await page.getByTestId("item-name-input").fill(name);
  const responsePromise = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/items" && r.request().method() === "POST",
  );
  await page.getByTestId("add-item-submit").click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  await expect(page.getByTestId("status")).toHaveAttribute("data-state", "ok");
}

test.use({ viewport: { width: 1280, height: 900 } });

test.afterEach(async () => {
  await deleteRunItems();
});

test("open the Items page, see every saved item, and add a new one through the form", async ({ page }) => {
  test.setTimeout(60000);
  page = newSkyrampPlaywrightPage(page);
  const names = [`${run}-j-one`, `${run}-j-two`, `${run}-j-three`];
  for (const name of names) await createItemViaApi(name);
  const added = `${run}-j-added`;

  await test.step("1. open the Items page: every saved item is listed and the list matches Total items", async () => {
    await openItemsPage(page);
    await expect
      .soft(async () => expect((await itemTexts(page)).filter((t) => t.startsWith(`${run}-j-`))).toEqual(names))
      .toPass({ timeout: 5000 });
    await expect.soft(entry(page, names[2])).toHaveCount(1);
    const total = await page.getByTestId("item-count").getAttribute("data-count");
    await expect.soft(page.getByTestId("item-list").getByTestId("item")).toHaveCount(Number(total));
    await expect.soft(page.getByTestId("item-list")).toHaveAttribute("data-count", String(total));
  });

  await test.step("2. add a new item through the form: it appears without a reload and the list grows by one", async () => {
    const before = await page.getByTestId("item-list").getByTestId("item").count();
    await page.evaluate(() => {
      (window as unknown as { __noReload: boolean }).__noReload = true;
    });
    await addThroughForm(page, added);
    expect.soft(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
    await expect.soft(entry(page, added)).toBeVisible();
    await expect.soft(page.getByTestId("item-list").getByTestId("item")).toHaveCount(before + 1);
    await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
    const total = await page.getByTestId("item-count").getAttribute("data-count");
    await expect.soft(page.getByTestId("item-list").getByTestId("item")).toHaveCount(Number(total));
    await expect.soft(async () =>
      expect((await itemTexts(page)).filter((t) => t.startsWith(`${run}-j-`))).toEqual([...names, added]),
    ).toPass({ timeout: 5000 });
  });
});

test("the Items page lists every saved item by name, the most recently saved one included", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [`${run}-a-one`, `${run}-a-two`, `${run}-a-three`];
  for (const name of names) await createItemViaApi(name);

  await openItemsPage(page);
  await expect(async () =>
    expect((await itemTexts(page)).filter((t) => t.startsWith(`${run}-a-`))).toEqual(names),
  ).toPass({ timeout: 5000 });
  await expect(entry(page, names[2])).toHaveCount(1);
});

test("the number of list entries equals the Total items count", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  await createItemViaApi(`${run}-b-one`);

  await openItemsPage(page);
  const total = await page.getByTestId("item-count").getAttribute("data-count");
  expect(Number(total)).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId("item-list").getByTestId("item")).toHaveCount(Number(total));
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", String(total));
});

test("an item added through the form appears in the list without a page reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = `${run}-c-added`;

  await openItemsPage(page);
  await page.evaluate(() => {
    (window as unknown as { __noReload: boolean }).__noReload = true;
  });
  await addThroughForm(page, name);
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
  await expect(entry(page, name)).toBeVisible();
  await expect(entry(page, name)).toHaveText(name);
});

test("after adding through the form the list grows by exactly one and matches Total items", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  // One saved item first, so the list is not empty before the add.
  await createItemViaApi(`${run}-d-seed`);
  const name = `${run}-d-added`;

  await openItemsPage(page);
  const before = await page.getByTestId("item-list").getByTestId("item").count();
  await addThroughForm(page, name);
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
  await expect(page.getByTestId("item-list").getByTestId("item")).toHaveCount(before + 1);
  const total = await page.getByTestId("item-count").getAttribute("data-count");
  await expect(page.getByTestId("item-list").getByTestId("item")).toHaveCount(Number(total));
});
