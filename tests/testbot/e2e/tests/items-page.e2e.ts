// Items page (e2e-frontend) against the items API: EWA-6 AC2 and AC3.
// Drafted from a Skyramp walk of the add-item form, then fitted to the ItemsPage page object.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ItemsPage, createItem, deleteItemsNamed, uniqueName, uiUrl } from "../items-page";

const PREFIX = "tb-items-page";

// The list and the Total items count are shared app state: tests in this file run in order, in one worker.

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, [PREFIX]);
});

test("Items page lists every saved item by name and as many entries as Total items (EWA-6 AC2)", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName(`${PREFIX}-a`), uniqueName(`${PREFIX}-b`), uniqueName(`${PREFIX}-c`)];
  for (const name of names) await createItem(request, name);

  const items = new ItemsPage(page);
  await items.open();
  for (const name of names) await expect.soft(items.entry(name)).toHaveCount(1);
  const total = await items.shownTotal();
  await expect(items.entries).toHaveCount(total);
});

test("Items page shows a single newly saved item instead of the empty state (EWA-6 AC2)", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName(`${PREFIX}-solo`);
  await createItem(request, name);

  const items = new ItemsPage(page);
  await items.open();
  await expect.soft(items.entry(name)).toHaveCount(1);
  await expect(items.emptyState).toBeHidden();
});

test("an item added through the form is listed without a reload (EWA-6 AC3)", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName(`${PREFIX}-add`);
  const items = new ItemsPage(page);
  await items.open();
  const before = await items.entries.count();
  await page.evaluate(() => ((window as any).__noReload = 1));

  await items.nameInput.fill(name);
  const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await items.addButton.click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);

  await expect(items.status).toHaveText(`Added "${name}"`);
  await expect.soft(items.entry(name)).toHaveCount(1);
  await expect.soft(items.entries).toHaveCount(before + 1);
  expect(await page.evaluate(() => (window as any).__noReload)).toBe(1);
});

test("journey: see every item on the Items page", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName(`${PREFIX}-j1a`), uniqueName(`${PREFIX}-j1b`)];
  for (const name of names) await createItem(request, name);
  const items = new ItemsPage(page);

  await test.step("1. open the Items page and see one entry per saved item", async () => {
    await page.goto(`${uiUrl}/`);
    await items.waitLoaded();
    for (const name of names) await expect.soft(items.entry(name)).toHaveCount(1);
    await expect.soft(items.emptyState).toBeHidden();
  });

  await test.step("2. read the list against the Total items count", async () => {
    const total = await items.shownTotal();
    await expect.soft(items.entries).toHaveCount(total);
  });
});

test("journey: add an item and see it listed", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName(`${PREFIX}-j2`);
  const items = new ItemsPage(page);
  let before = 0;

  await test.step("1. type a new item name into the Item name field", async () => {
    await page.goto(`${uiUrl}/`);
    await items.waitLoaded();
    before = await items.entries.count();
    await page.evaluate(() => ((window as any).__noReload = 1));
    await items.nameInput.fill(name);
    await expect.soft(items.nameInput).toHaveValue(name);
    await expect.soft(items.entry(name)).toHaveCount(0);
    await expect.soft(items.entries).toHaveCount(before);
  });

  await test.step("2. click Add and see the item listed without a reload", async () => {
    const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await items.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name });
    await expect.soft(items.status).toHaveText(`Added "${name}"`);
    await expect.soft(items.entry(name)).toHaveCount(1);
    await expect.soft(items.entries).toHaveCount(before + 1);
    expect.soft(await page.evaluate(() => (window as any).__noReload)).toBe(1);
  });
});
