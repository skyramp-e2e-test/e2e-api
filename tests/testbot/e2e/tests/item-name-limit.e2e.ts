import { test, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, pageUrl, uniqueName } from "../support/items-api";

test.use({ viewport: { width: 1280, height: 900 } });

test("a too-long item name is refused with the length error, then a 50-character name is added", async ({ page, request }) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(15000);
  page = newSkyrampPlaywrightPage(page);
  const tooLong = uniqueName(51, "a");
  const atLimit = uniqueName(50, "b");
  const input = page.getByTestId("item-name-input");
  const status = page.getByTestId("status");
  const countValue = page.getByTestId("item-count-value");
  const items = page.getByTestId("item-list").getByTestId("item");
  let countBefore = NaN;

  try {
    await test.step("1. open the items page", async () => {
      await page.goto(`${pageUrl}/`);
      await expect(input).toBeVisible();
      await expect(page.getByTestId("item-list")).toBeAttached();
      await expect(countValue).toHaveText(/^\d+$/);
      countBefore = Number(await countValue.textContent());
      await expect(items.filter({ hasText: tooLong })).toHaveCount(0);
      await expect(items.filter({ hasText: atLimit })).toHaveCount(0);
    });

    await test.step("2. submit a 51-character name and see the length error", async () => {
      await input.fill(tooLong);
      const responsePromise = page.waitForResponse(
        (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
      );
      await page.getByTestId("add-item-submit").click();
      const response = await responsePromise;
      expect.soft(response.request().postDataJSON()).toEqual({ name: tooLong });
      await expect.soft(status).toHaveText("Failed to add item: name must be at most 50 characters");
      await expect.soft(status).toHaveAttribute("data-state", "error");
      await expect.soft(items.filter({ hasText: tooLong })).toHaveCount(0);
      await expect.soft(countValue).toHaveText(String(countBefore));
      await expect.soft(input).toHaveValue(tooLong);
    });

    await test.step("3. replace it with a 50-character name and add it", async () => {
      await input.fill(atLimit);
      const responsePromise = page.waitForResponse(
        (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
      );
      await page.getByTestId("add-item-submit").click();
      const response = await responsePromise;
      expect.soft(response.request().postDataJSON()).toEqual({ name: atLimit });
      await expect.soft(status).toHaveText(`Added "${atLimit}"`);
      await expect.soft(status).toHaveAttribute("data-state", "ok");
      await expect.soft(items.filter({ hasText: atLimit })).toHaveText([atLimit]);
      await expect.soft(countValue).toHaveText(String(countBefore + 1));
      await expect.soft(input).toHaveValue("");
    });

    await test.step("after a reload, the 50-character item is listed and the too-long one is not", async () => {
      await page.reload();
      await expect(items.filter({ hasText: atLimit })).toHaveText([atLimit]);
      await expect(items.filter({ hasText: tooLong })).toHaveCount(0);
      await expect(countValue).toHaveText(String(countBefore + 1));
    });
  } finally {
    await deleteItemsNamed(request, [tooLong, atLimit]);
  }
});
