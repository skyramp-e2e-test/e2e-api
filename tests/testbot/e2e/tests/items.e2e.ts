// EWA-6 AC2 and AC3 on the Items page (e2e-frontend), drafted from a Skyramp walk.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ItemsPage, createItem, deleteItemsNamed, itemCount, uiUrl, uniqueName } from "./items-page";

test.describe("Items page", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made.splice(0));
  });

  test("shows one entry per saved item, each with its name, the last-saved included", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const items = new ItemsPage(page);
    const seeded = [uniqueName("Seed one"), uniqueName("Seed two"), uniqueName("Seed three")];
    for (const name of seeded) {
      made.push(name);
      await createItem(request, name);
    }
    const apiCount = await itemCount(request);

    await items.open();

    for (const name of seeded) {
      await expect.soft(items.entry(name), `entry for "${name}"`).toHaveCount(1);
    }
    await expect.soft(items.entries).toHaveCount(apiCount);
    await expect(items.totalValue).toHaveText(String(apiCount));
    expect(await items.entries.count()).toBe(Number(await items.totalValue.textContent()));
  });

  test("adds an item from the form and lists it without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const items = new ItemsPage(page);
    const name = uniqueName("Form item");
    made.push(name);

    await items.open();
    const before = await items.entries.count();
    await page.evaluate(() => ((window as unknown as { noReload: boolean }).noReload = true));

    await items.nameInput.fill(name);
    const responsePromise = page.waitForResponse("**/api/items**");
    await items.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name });

    await expect(items.status).toHaveText(`Added "${name}"`);
    await expect.soft(items.entry(name)).toBeVisible();
    await expect.soft(items.entries).toHaveCount(before + 1);
    expect(await page.evaluate(() => (window as unknown as { noReload?: boolean }).noReload)).toBe(true);
  });

  test("journey: sees every saved item, then adds one that appears without a reload", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const items = new ItemsPage(page);
    const seeded = [uniqueName("Journey one"), uniqueName("Journey two"), uniqueName("Journey three")];
    const added = uniqueName("Journey added");
    made.push(...seeded, added);
    for (const name of seeded) await createItem(request, name);

    await test.step("1. open the Items page and see every saved item", async () => {
      await page.goto(`${uiUrl}/`);
      await items.waitLoaded();
      for (const name of seeded) {
        await expect.soft(items.entry(name), `entry for "${name}"`).toHaveCount(1);
      }
      await expect.soft(items.entries).toHaveCount(Number(await items.totalValue.textContent()));
    });

    await test.step("2. add a new item and see it listed without a reload", async () => {
      const before = await items.entries.count();
      await page.evaluate(() => ((window as unknown as { noReload: boolean }).noReload = true));
      await items.nameInput.fill(added);
      const responsePromise = page.waitForResponse("**/api/items**");
      await items.addButton.click();
      checkRequestPayload((await responsePromise).request().postDataJSON(), { name: added });
      await expect.soft(items.status).toHaveText(`Added "${added}"`);
      await expect.soft(items.entry(added)).toBeVisible();
      await expect.soft(items.entries).toHaveCount(before + 1);
      expect.soft(await page.evaluate(() => (window as unknown as { noReload?: boolean }).noReload)).toBe(true);
    });

    for (const name of [...seeded, added]) {
      await expect.soft(items.entry(name), `final entry for "${name}"`).toHaveCount(1);
    }
    await expect(items.entries).toHaveCount(Number(await items.totalValue.textContent()));
  });
});
