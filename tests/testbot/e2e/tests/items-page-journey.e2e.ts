// Journey: see every saved item on the Items page, then add one through the form (EWA-6 AC2, AC3; pasted text AC1).
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { createItem, deleteItemsNamed, pageUrl, uniqueName, type Item } from "../items-api";

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

test("sees every saved item on the Items page and adds a new one", async ({ page, request }) => {
  test.setTimeout(90000);
  page = newSkyrampPlaywrightPage(page);
  const seeded: Item[] = [];
  for (const label of ["a", "b", "c"]) {
    const name = uniqueName(`journey-${label}`);
    made.push(name);
    seeded.push(await createItem(request, name));
  }
  const list = page.getByTestId("item-list");
  const entries = list.getByTestId("item");
  const status = page.getByTestId("status");
  let before = 0;

  await test.step("1. open the Items page and see every saved item", async () => {
    await page.goto(`${pageUrl}/`);
    await expect(status).toHaveText("");
    await expect(status).not.toHaveAttribute("data-state", "error");
    await expect(page.getByTestId("empty-state")).toBeHidden();
    for (const item of seeded) {
      const entry = entries.filter({ hasText: item.name });
      await expect.soft(entry, `entry for ${item.name}`).toHaveCount(1);
      await expect.soft(entry, `entry for ${item.name}`).toHaveAttribute("data-item-id", String(item.id));
    }
    const total = await page.getByTestId("item-count").getAttribute("data-count");
    await expect.soft(entries).toHaveCount(Number(total));
    before = Number(total);
  });

  const name = uniqueName("journey-added");
  made.push(name);
  await test.step("2. add a new item through the form, without a reload", async () => {
    await page.getByTestId("item-name-input").fill(name);
    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await page.getByTestId("add-item-submit").click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name });
    await expect(status).toHaveText(`Added "${name}"`);
    await expect(page.getByTestId("item-name-input")).toHaveValue("");
    await expect.soft(entries.filter({ hasText: name })).toHaveCount(1);
    await expect.soft(entries).toHaveCount(before + 1);
    await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(before + 1));
  });

  await test.step("outcome: after a reload every saved item, the added one included, is listed", async () => {
    await page.reload();
    await expect(status).toHaveText("");
    for (const itemName of [...seeded.map((i) => i.name), name]) {
      await expect.soft(entries.filter({ hasText: itemName }), `entry for ${itemName}`).toHaveCount(1);
    }
    const total = await page.getByTestId("item-count").getAttribute("data-count");
    await expect(entries).toHaveCount(Number(total));
  });
});
