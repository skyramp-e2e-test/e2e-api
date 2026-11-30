// Items page (e2e-frontend) against the running e2e-api: EWA-6 AC2 and AC3.
// Recorded with the Skyramp walk helper, then fitted to items-page.ts.
import { test, expect } from "@playwright/test";
import { checkRequestPayload } from "@skyramp/skyramp";
import { ItemsPage, seedItem, deleteItemsNamed, uniqueName } from "../items-page";

test.describe("Items page", () => {
  const created: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, created.splice(0));
  });

  test("lists one entry per saved item, each showing its name, including the newest", async ({ page, request }) => {
    const first = uniqueName("first");
    const newest = uniqueName("newest");
    created.push(first, newest);
    await seedItem(request, first);
    await seedItem(request, newest);

    const items = new ItemsPage(page);
    await items.open();

    await expect(items.entries.filter({ hasText: first })).toHaveCount(1);
    await expect(items.entries.filter({ hasText: first })).toHaveText(first);
    await expect(items.entries.filter({ hasText: newest })).toHaveCount(1);
    await expect(items.entries.filter({ hasText: newest })).toHaveText(newest);
  });

  test("shows as many list entries as the Total items count", async ({ page, request }) => {
    const name = uniqueName("count");
    created.push(name);
    await seedItem(request, name);

    const items = new ItemsPage(page);
    await items.open();

    const total = (await items.countValue.textContent())?.trim() ?? "";
    expect(total).toMatch(/^\d+$/);
    await expect(items.list).toHaveAttribute("data-count", total);
    await expect(items.entries).toHaveCount(Number(total));
  });

  test("adds an item from the form and lists it without a reload", async ({ page }) => {
    const name = uniqueName("form");
    created.push(name);

    const items = new ItemsPage(page);
    await items.open();
    await items.page.evaluate(() => { (window as unknown as { __noReload: boolean }).__noReload = true; });

    await items.nameInput.fill(name);
    const posted = items.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await items.addButton.click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name });
    expect(response.status()).toBe(201);

    await expect(items.status).toHaveText(`Added "${name}"`);
    await expect(items.entryNamed(name)).toHaveCount(1);
    await expect(items.entryNamed(name)).toHaveText(name);
    expect(await items.page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
  });
});
