import { test, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext, Page } from "@playwright/test";

const uiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

test.use({ baseURL: uiUrl });

async function stubItems(page: Page, items: unknown[]) {
  await page.route("**/api/items/count", (route) => route.fulfill({ json: { count: items.length } }));
  await page.route("**/api/items", (route) => route.fulfill({ json: items }));
}

async function rowTexts(page: Page, count: number) {
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", String(count));
  // textContent, not innerText: innerText would collapse the whitespace this checks.
  return page.getByTestId("item").evaluateAll((rows) => rows.map((r) => r.textContent));
}

async function deleteItemsNamed(request: APIRequestContext, name: string) {
  const items = await (await request.get(`${apiUrl}/api/items`)).json();
  for (const item of items) {
    if (item.name === name) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

async function readCount(page: Page) {
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
  return Number(await page.getByTestId("item-count-value").textContent());
}

// Adds an item through the form and checks the request, the status, the row and the count.
async function addItemThroughForm(page: Page, name: string) {
  const before = await readCount(page);
  await page.getByTestId("item-name-input").fill(`  ${name}  `);
  const posted = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/items"));
  await page.getByTestId("add-item-submit").click();
  expect((await posted).postDataJSON()).toEqual({ name });
  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  const row = page.getByTestId("item").filter({ hasText: name });
  await expect(row).toHaveCount(1);
  expect(await row.evaluate((r) => r.textContent)).toBe(name);
  await expect(page.getByTestId("item-count-value")).toHaveText(String(before + 1));
}

test.describe("item labels", () => {
  test("string labels with surrounding whitespace are shown trimmed", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    await stubItems(page, ["  Apple  ", "\tBanana\n"]);
    await page.goto("/");
    expect(await rowTexts(page, 2)).toEqual(["Apple", "Banana"]);
  });

  test("a number item is shown as its string form", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    await stubItems(page, [42]);
    await page.goto("/");
    expect(await rowTexts(page, 1)).toEqual(["42"]);
  });

  test("an item added through the form is labelled by its name", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = `Pear ${Date.now()}`;
    try {
      await page.goto("/");
      await addItemThroughForm(page, name);
    } finally {
      await deleteItemsNamed(request, name);
    }
  });

  test("see the item list with tidy labels, then add an item", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const stamp = Date.now();
    const apple = `Apple ${stamp}`;
    const name = `Pear ${stamp}`;
    try {
      await test.step("1. open the items page and see tidy labels", async () => {
        await request.post(`${apiUrl}/api/items`, { data: { name: `  ${apple}  ` } });
        await page.goto("/");
        const row = page.getByTestId("item").filter({ hasText: apple });
        await expect.soft(row).toHaveCount(1);
        expect.soft(await row.evaluate((r) => r.textContent)).toBe(apple);
      });
      await test.step("2. add an item through the form", async () => {
        await addItemThroughForm(page, name);
      });
    } finally {
      await deleteItemsNamed(request, apple);
      await deleteItemsNamed(request, name);
    }
  });
});
