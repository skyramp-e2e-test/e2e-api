// Item labels on the e2e-frontend items page are shown without leading or trailing whitespace.
import { test, expect, getBaseUrl, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";

const pageTimeout = 15000;
const frontendUrl = getBaseUrl("SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND", "http://localhost:8080");

// Answers the page's GET /api/items (exact path, not /count) with `body`, then opens the page.
async function openWithItems(rawPage: Page, body: unknown) {
  await rawPage.route(
    (url) => new URL(url).pathname === "/api/items",
    (route) =>
      route.request().method() === "GET"
        ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) })
        : route.continue(),
  );
  rawPage.setDefaultTimeout(pageTimeout);
  const page = newSkyrampPlaywrightPage(rawPage);
  await page.goto(`${frontendUrl}/`);
  return page;
}

test.describe("item labels", () => {
  test("string items are shown trimmed", async ({ page: rawPage }) => {
    const page = await openWithItems(rawPage, ["  apple  ", "\tbanana\n"]);
    const list = page.getByTestId("item-list");
    await expect(list).toHaveAttribute("data-count", "2");
    expect(await list.locator('[data-testid="item"][data-index="0"]').textContent()).toBe("apple");
    expect(await list.locator('[data-testid="item"][data-index="1"]').textContent()).toBe("banana");
  });

  test("a number is shown as its string and inner spaces are kept", async ({ page: rawPage }) => {
    const page = await openWithItems(rawPage, [42, "red apple"]);
    const list = page.getByTestId("item-list");
    await expect(list).toHaveAttribute("data-count", "2");
    expect(await list.locator('[data-testid="item"][data-index="0"]').textContent()).toBe("42");
    expect(await list.locator('[data-testid="item"][data-index="1"]').textContent()).toBe("red apple");
  });

  test("a whitespace-only item is shown with an empty label and still counted", async ({ page: rawPage }) => {
    const page = await openWithItems(rawPage, ["   "]);
    const list = page.getByTestId("item-list");
    await expect(list).toHaveAttribute("data-count", "1");
    await expect(list.getByTestId("item")).toHaveCount(1);
    expect(await list.getByTestId("item").textContent()).toBe("");
    await expect(page.getByTestId("empty-state")).toBeHidden();
  });

  test("an object item's name or title is shown trimmed", async ({ page: rawPage }) => {
    const page = await openWithItems(rawPage, [
      { id: "1", name: "  Widget  " },
      { id: "2", title: " Gadget " },
    ]);
    const list = page.getByTestId("item-list");
    await expect(list).toHaveAttribute("data-count", "2");
    expect.soft(await list.locator('[data-item-id="1"]').textContent()).toBe("Widget");
    expect.soft(await list.locator('[data-item-id="2"]').textContent()).toBe("Gadget");
  });
});
