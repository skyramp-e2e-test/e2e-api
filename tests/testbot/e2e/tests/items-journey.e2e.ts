// Journey: open the Items page, see every saved item, add a new one (EWA-6 AC2, AC3).
import { test, expect } from "@playwright/test";
import { checkRequestPayload } from "@skyramp/skyramp";
import { ItemsPage, frontendUrl, seedItem, deleteItemsNamed, uniqueName } from "../items-page";

test("user opens the Items page, sees every saved item and adds a new one", async ({ page, request }) => {
  const seeded = [uniqueName("journey-a"), uniqueName("journey-b")];
  const added = uniqueName("journey-new");
  try {
    for (const name of seeded) await seedItem(request, name);
    const items = new ItemsPage(page);

    await test.step("1. open the Items page and see every saved item", async () => {
      await page.goto(`${frontendUrl}/`);
      await expect(items.list).toHaveAttribute("data-count", /\d+/);
      await expect(items.countBox).toHaveAttribute("data-state", "ok");
      for (const name of seeded) {
        await expect.soft(items.entryNamed(name)).toHaveCount(1);
      }
      const total = (await items.countValue.textContent())?.trim() ?? "";
      await expect.soft(items.list).toHaveAttribute("data-count", total);
    });

    await test.step("2. add a new item from the form and see it without a reload", async () => {
      await items.page.evaluate(() => { (window as unknown as { __noReload: boolean }).__noReload = true; });
      await items.nameInput.fill(added);
      const posted = items.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
      await items.addButton.click();
      checkRequestPayload((await posted).request().postDataJSON(), { name: added });
      await expect.soft(items.status).toHaveText(`Added "${added}"`);
      await expect.soft(items.entryNamed(added)).toHaveCount(1);
      expect.soft(await items.page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
    });

    await test.step("outcome: the list holds every saved item and the new one, matching Total items", async () => {
      await expect(items.countBox).toHaveAttribute("data-state", "ok");
      for (const name of [...seeded, added]) {
        await expect.soft(items.entryNamed(name)).toHaveCount(1);
      }
      const total = (await items.countValue.textContent())?.trim() ?? "";
      await expect.soft(items.list).toHaveAttribute("data-count", total);
    });
  } finally {
    await deleteItemsNamed(request, [...seeded, added]);
  }
});
