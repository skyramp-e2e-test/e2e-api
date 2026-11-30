// EWA-6 AC2 and AC3 on a store with no or one item. These tests empty the API store first,
// so run this file on its own (tests in one file run one at a time).
import { test, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { createItem, deleteAllItems, pageUrl, uniqueName } from "../support/items-api";

test.beforeEach(async ({ request }) => {
  await deleteAllItems(request);
});

test.afterEach(async ({ request }) => {
  await deleteAllItems(request);
});

test("with one item saved the page shows that entry and hides the empty state", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Only item");
  await createItem(request, name);

  await page.goto(`${pageUrl}/`);
  await expect(page.getByTestId("status")).toHaveText("");
  await expect.soft(page.getByTestId("item")).toHaveCount(1);
  await expect.soft(page.getByTestId("item")).toHaveText([name]);
  await expect(page.getByTestId("empty-state")).toBeHidden();
});

test("the first item added with the form on an empty list is shown without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("First item");

  await page.goto(`${pageUrl}/`);
  await expect(page.getByTestId("status")).toHaveText("");
  await expect(page.getByTestId("empty-state")).toBeVisible();

  await page.getByTestId("item-name-input").fill(name);
  await page.getByTestId("add-item-submit").click();
  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  await expect.soft(page.getByTestId("item")).toHaveText([name]);
  await expect(page.getByTestId("empty-state")).toBeHidden();
});
