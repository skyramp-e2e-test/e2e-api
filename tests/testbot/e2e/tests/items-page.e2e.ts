// Items page (e2e-frontend) against the running API: EWA-6 AC2 and AC3.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { createItem, deleteItemsNamed, pageUrl, uniqueName, type Item } from "../items-api";

test.describe("Items page", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made.splice(0));
  });

  test("lists each seeded item by name and id (EWA-6 AC2)", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const seeded: Item[] = [];
    for (const label of ["a", "b", "c"]) {
      const name = uniqueName(`list-${label}`);
      made.push(name);
      seeded.push(await createItem(request, name));
    }

    await page.goto(`${pageUrl}/`);
    const list = page.getByTestId("item-list");
    await expect(page.getByTestId("status")).toHaveText("");
    await expect(page.getByTestId("status")).not.toHaveAttribute("data-state", "error");
    await expect(page.getByTestId("empty-state")).toBeHidden();

    for (const item of seeded) {
      const entry = list.getByTestId("item").filter({ hasText: item.name });
      await expect.soft(entry, `entry for ${item.name}`).toHaveCount(1);
      await expect.soft(entry, `entry for ${item.name}`).toHaveText(item.name);
      await expect.soft(entry, `entry for ${item.name}`).toHaveAttribute("data-item-id", String(item.id));
    }
    const total = await page.getByTestId("item-count").getAttribute("data-count");
    await expect(list.getByTestId("item")).toHaveCount(Number(total));
  });

  test("shows as many entries as its Total items count (EWA-6 AC2)", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("count");
    made.push(name);
    await createItem(request, name);

    await page.goto(`${pageUrl}/`);
    await expect(page.getByTestId("status")).toHaveText("");
    const countEl = page.getByTestId("item-count");
    await expect(countEl).toHaveAttribute("data-state", "ok");
    const total = await countEl.getAttribute("data-count");
    await expect(page.getByTestId("item-count-value")).toHaveText(String(total));
    await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", String(total));
    await expect(page.getByTestId("item-list").getByTestId("item")).toHaveCount(Number(total));
  });

  test("lists an item added through the form in place (EWA-6 AC3)", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    // One saved item first so the page is not empty and the added one is not the only entry.
    const existing = uniqueName("form-existing");
    made.push(existing);
    await createItem(request, existing);

    await page.goto(`${pageUrl}/`);
    const list = page.getByTestId("item-list");
    await expect(page.getByTestId("status")).toHaveText("");
    const before = Number(await list.getAttribute("data-count"));

    const name = uniqueName("form-added");
    made.push(name);
    await page.getByTestId("item-name-input").fill(name);
    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await page.getByTestId("add-item-submit").click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name });
    expect(response.status()).toBe(201);

    const status = page.getByTestId("status");
    await expect(status).toHaveText(`Added "${name}"`);
    await expect(status).toHaveAttribute("data-state", "ok");
    await expect(page.getByTestId("item-name-input")).toHaveValue("");
    expect(page.url()).toBe(`${pageUrl}/`);

    const added = list.getByTestId("item").filter({ hasText: name });
    await expect.soft(added).toHaveCount(1);
    await expect.soft(added).toHaveText(name);
    await expect.soft(list.getByTestId("item")).toHaveCount(before + 1);
    await expect(page.getByTestId("item-count-value")).toHaveText(String(before + 1));
  });
});
