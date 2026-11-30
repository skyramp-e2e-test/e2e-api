import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { createItem, deleteItemsNamed, itemEntry, uiUrl, uniqueName } from "./items-data";

test.describe("Items page", () => {
  const made: string[] = [];
  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made.splice(0));
  });

  // EWA-6 AC2
  test("shows one entry per saved item with its name, matching Total items", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const names = [uniqueName("page-a"), uniqueName("page-b"), uniqueName("page-c")];
    made.push(...names);
    for (const name of names) await createItem(request, name);

    await page.goto(`${uiUrl}/`);
    await expect(page.getByTestId("status")).toHaveText("");
    for (const name of names) await expect.soft(itemEntry(page, name)).toHaveCount(1);
    const entries = page.getByTestId("item-list").getByTestId("item");
    const shown = (await entries.allTextContents()).filter((t) => names.includes(t));
    expect.soft(shown).toEqual(names);
    await expect(entries).toHaveCount(Number(await page.getByTestId("item-count-value").textContent()));
  });

  // EWA-6 AC3
  test("shows an item added through the form without a reload", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    made.push(uniqueName("page-existing"));
    await createItem(request, made[0]);
    const name = uniqueName("page-added");
    made.push(name);

    await page.goto(`${uiUrl}/`);
    await expect(page.getByTestId("status")).toHaveText("");
    const entries = page.getByTestId("item-list").getByTestId("item");
    const before = await entries.count();

    await page.getByTestId("item-name-input").fill(name);
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await page.getByTestId("add-item-submit").click();
    checkRequestPayload((await posted).request().postDataJSON(), { name });

    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect.soft(itemEntry(page, name)).toHaveCount(1);
    await expect(entries).toHaveCount(before + 1);
  });

  // EWA-6 AC2, EWA-6 AC3
  test("journey: see every item, add one and see it appear", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const seeded = [uniqueName("journey-a"), uniqueName("journey-b")];
    const added = uniqueName("journey-added");
    made.push(...seeded, added);
    for (const name of seeded) await createItem(request, name);
    const entries = page.getByTestId("item-list").getByTestId("item");
    const totalItems = page.getByTestId("item-count-value");

    await test.step("1. open the Items page and see every saved item", async () => {
      await page.goto(`${uiUrl}/`);
      await expect(page.getByTestId("status")).toHaveText("");
      for (const name of seeded) await expect.soft(itemEntry(page, name)).toHaveCount(1);
      await expect.soft(entries).toHaveCount(Number(await totalItems.textContent()));
    });

    await test.step("2. add an item through the form and see it without a reload", async () => {
      await page.getByTestId("item-name-input").fill(added);
      const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
      await page.getByTestId("add-item-submit").click();
      checkRequestPayload((await posted).request().postDataJSON(), { name: added });
      await expect.soft(page.getByTestId("status")).toHaveText(`Added "${added}"`);
      await expect.soft(itemEntry(page, added)).toHaveCount(1);
      for (const name of seeded) await expect.soft(itemEntry(page, name)).toHaveCount(1);
      await expect(entries).toHaveCount(Number(await totalItems.textContent()));
    });
  });
});
