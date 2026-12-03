import { test, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, pageUrl, uniqueName } from "../support/items-api";

test.use({ viewport: { width: 1280, height: 900 } });

test("the items page shows the API length error for a 51-character name and adds nothing", async ({ page, request }) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(15000);
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName(51, "a");

  try {
    await page.goto(`${pageUrl}/`);
    const input = page.getByTestId("item-name-input");
    const status = page.getByTestId("status");
    const items = page.getByTestId("item-list").getByTestId("item");
    await expect(input).toBeVisible();
    await expect(status).toHaveText("");

    await input.fill(name);
    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await page.getByTestId("add-item-submit").click();
    const response = await responsePromise;
    expect(response.request().postDataJSON()).toEqual({ name });
    expect(response.status()).toBe(400);

    await expect(status).toHaveText("Failed to add item: name must be at most 50 characters");
    await expect(status).toHaveAttribute("data-state", "error");
    await expect(input).toHaveValue(name);
    await expect(items.filter({ hasText: name })).toHaveCount(0);

    await page.reload();
    await expect(status).toHaveText("");
    await expect(items.filter({ hasText: name })).toHaveCount(0);
  } finally {
    await deleteItemsNamed(request, [name]);
  }
});
