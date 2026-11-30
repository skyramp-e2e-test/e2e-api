// Items page (e2e-frontend) against the running e2e-api: EWA-6 AC2 and AC3.
// Drafted with the Skyramp walk helper, then fitted to this package.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { createItem, deleteItemsNamed, getCount, uiUrl, uniqueName } from "../support/items-api";

const entries = (page: Page) => page.getByTestId("item-list").getByTestId("item");
const totalValue = (page: Page) => page.getByTestId("item-count-value");

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  // The list has loaded when the status clears and the total shows a number.
  await expect(page.getByTestId("status")).toHaveText("");
  await expect(totalValue(page)).toHaveText(/^\d+$/);
}

test.describe("Items page", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made.splice(0));
  });

  test("shows one entry per saved item by name, including the newest", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const first = uniqueName("first");
    const newest = uniqueName("newest");
    made.push(first, newest);
    await createItem(request, first);
    await createItem(request, newest);
    const saved = await getCount(request);

    await openItemsPage(page);

    await expect.soft(totalValue(page)).toHaveText(String(saved));
    await expect.soft(entries(page).filter({ hasText: first })).toHaveCount(1);
    await expect.soft(entries(page).filter({ hasText: newest })).toHaveCount(1);
    await expect(entries(page)).toHaveCount(saved);
  });

  test("adds an item through the form and lists it without a reload", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    // Seed one item so the page has a list before the add.
    const seeded = uniqueName("seed");
    made.push(seeded);
    await createItem(request, seeded);
    await openItemsPage(page);
    const before = Number(await totalValue(page).textContent());
    const shownBefore = await entries(page).count();
    let navigations = 0;
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) navigations += 1;
    });

    const name = uniqueName("added");
    made.push(name);
    await page.getByTestId("item-name-input").fill(name);
    const posted = page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await page.getByTestId("add-item-submit").click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name });
    expect(response.status()).toBe(201);

    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    expect(navigations).toBe(0);
    await expect.soft(totalValue(page)).toHaveText(String(before + 1));
    await expect.soft(entries(page)).toHaveCount(shownBefore + 1);
    await expect.soft(entries(page).filter({ hasText: name })).toHaveCount(1);
    await expect(entries(page)).toHaveCount(before + 1);
  });

  test("journey: open the Items page and see every saved item", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const older = uniqueName("j1-older");
    const newest = uniqueName("j1-newest");
    made.push(older, newest);
    await createItem(request, older);
    await createItem(request, newest);
    const saved = await getCount(request);

    await test.step("1. open the Items page after items were saved through the API", async () => {
      await page.goto(`${uiUrl}/`);
      await expect.soft(page.getByTestId("status")).toHaveText("");
      await expect.soft(totalValue(page)).toHaveText(String(saved));
    });

    await test.step("2. read the list", async () => {
      await expect.soft(entries(page).filter({ hasText: older })).toHaveCount(1);
      await expect.soft(entries(page).filter({ hasText: newest })).toHaveCount(1);
      await expect.soft(entries(page)).toHaveCount(saved);
    });
  });

  test("journey: add an item with the form and see it listed", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const seeded = uniqueName("j2-seed");
    made.push(seeded);
    await createItem(request, seeded);
    await openItemsPage(page);
    const before = Number(await totalValue(page).textContent());
    const shownBefore = await entries(page).count();
    let navigations = 0;
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) navigations += 1;
    });
    const name = uniqueName("j2-added");
    made.push(name);

    await test.step("1. type a unique name into the Item name field", async () => {
      await page.getByTestId("item-name-input").fill(name);
      await expect.soft(page.getByTestId("item-name-input")).toHaveValue(name);
      await expect.soft(entries(page)).toHaveCount(shownBefore);
    });

    await test.step("2. click Add", async () => {
      const posted = page.waitForResponse(
        (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
      );
      await page.getByTestId("add-item-submit").click();
      const response = await posted;
      checkRequestPayload(response.request().postDataJSON(), { name });
      await expect.soft(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    });

    await test.step("3. look at the list without reloading", async () => {
      expect.soft(navigations).toBe(0);
      await expect.soft(totalValue(page)).toHaveText(String(before + 1));
      await expect.soft(entries(page).filter({ hasText: name })).toHaveCount(1);
      await expect.soft(entries(page)).toHaveCount(shownBefore + 1);
      await expect.soft(entries(page)).toHaveCount(before + 1);
    });
  });
});
