import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { createItem, deleteItemsNamed, pagesUrl, uniqueName } from "../support/items-api";

// Items page (e2e-frontend public/index.html, public/app.js) against the running API.

const entries = (page: Page) => page.getByTestId("item-list").getByTestId("item");
const entryNamed = (page: Page, name: string) => entries(page).filter({ hasText: name });

async function openItemsPage(page: Page) {
  await page.goto(`${pagesUrl()}/`);
  await expect(page.getByTestId("status")).toHaveText("");
  await expect(page.getByTestId("item-count-value")).toHaveText(/^\d+$/);
}

async function addThroughForm(page: Page, name: string) {
  await page.getByTestId("item-name-input").fill(name);
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByTestId("add-item-submit").click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
}

test.describe("Items page", () => {
  const made: string[] = [];
  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made.splice(0));
  });

  // EWA-6 AC2
  test("lists every saved item by name, the last-created one included", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const a = uniqueName("a");
    const b = uniqueName("b");
    made.push(a, b);
    await createItem(request, a);
    await createItem(request, b);

    await openItemsPage(page);

    await expect.soft(entryNamed(page, a)).toHaveText([a]);
    await expect.soft(entryNamed(page, b)).toHaveText([b]);
    await expect.soft(page.getByTestId("empty-state")).toBeHidden();
    const total = Number(await page.getByTestId("item-count-value").textContent());
    await expect(entries(page)).toHaveCount(total);
  });

  // EWA-6 AC3
  test("an item added through the form appears without a reload, earlier items kept", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const seeds = [uniqueName("seed1"), uniqueName("seed2")];
    made.push(...seeds);
    for (const s of seeds) await createItem(request, s);

    await openItemsPage(page);
    const before = await entries(page).allTextContents();
    await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));

    const name = uniqueName("form");
    made.push(name);
    await addThroughForm(page, name);

    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
    await expect(page.getByTestId("item-name-input")).toHaveValue("");
    await expect.soft(entryNamed(page, name)).toHaveText([name]);
    await expect.soft(entries(page)).toHaveCount(before.length + 1);
    const after = await entries(page).allTextContents();
    expect(after).toEqual(expect.arrayContaining(before));
  });

  // EWA-6 AC2, AC3: the user journey
  test("sees every item on the Items page, then adds one and sees it listed", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const a = uniqueName("journey-a");
    const b = uniqueName("journey-b");
    made.push(a, b);
    await createItem(request, a);
    await createItem(request, b);

    let before: string[] = [];
    await test.step("1. open the Items page: every saved item is listed by name", async () => {
      await openItemsPage(page);
      await expect.soft(entryNamed(page, a)).toHaveText([a]);
      await expect.soft(entryNamed(page, b)).toHaveText([b]);
      const total = Number(await page.getByTestId("item-count-value").textContent());
      await expect.soft(entries(page)).toHaveCount(total);
      before = await entries(page).allTextContents();
    });

    await test.step("2. add an item with the form: it is listed straight away, without a reload", async () => {
      await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));
      const name = uniqueName("journey-new");
      made.push(name);
      await addThroughForm(page, name);
      await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
      expect.soft(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
      await expect.soft(entryNamed(page, name)).toHaveText([name]);
      expect.soft(await entries(page).allTextContents()).toEqual(expect.arrayContaining(before));
    });
  });
});
