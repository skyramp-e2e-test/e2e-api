// The page's item count line, read in words through formatCount (e2e-frontend public/format-count.js).
// Drafted with the Skyramp walk helper, then fitted: each step checked, request bodies of the adds kept.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext, Page } from "@playwright/test";

const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_API || "http://localhost:3000").replace(/\/+$/, "");
const uiUrl = (
  process.env.SKYRAMP_TEST_SERVICE_URL_UI ||
  process.env.SKYRAMP_TEST_SERVICE_URL_FRONTEND ||
  "http://localhost:8080"
).replace(/\/+$/, "");

// Every test here needs the whole item store in a known state, so they run one at a time.
test.describe.configure({ mode: "serial" });

async function clearItems(request: APIRequestContext): Promise<void> {
  const res = await request.get(`${apiUrl}/api/items`);
  expect(res.status()).toBe(200);
  const items: Array<{ id: number | string }> = await res.json();
  for (const item of items) {
    const del = await request.delete(`${apiUrl}/api/items/${item.id}`);
    expect([204, 404]).toContain(del.status());
  }
}

async function apiCount(request: APIRequestContext): Promise<unknown> {
  return (await request.get(`${apiUrl}/api/items/count`)).json();
}

async function addThroughForm(page: Page, name: string): Promise<void> {
  await page.getByTestId("item-name-input").fill(name);
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add" }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
}

function wrap(page: Page): Page {
  page.setDefaultTimeout(15000);
  return newSkyrampPlaywrightPage(page);
}

test.afterEach(async ({ request }) => {
  await clearItems(request);
});

test("an empty store shows the count line as No items", async ({ page, request }) => {
  await clearItems(request);
  page = wrap(page);
  await page.goto(`${uiUrl}/`);
  const count = page.getByTestId("item-count");
  await expect(page.getByTestId("item-count-value")).not.toHaveText("…");
  await expect(count).toHaveText("Total: No items");
  await expect(page.getByTestId("item-count-value")).toHaveText("No items");
  await expect(count).toHaveAttribute("data-state", "ok");
  await expect(count).toHaveAttribute("data-count", "0");
});

test("adding one item through the form shows the count as 1 item without a reload", async ({ page, request }) => {
  await clearItems(request);
  page = wrap(page);
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("item-count")).toHaveText("Total: No items");
  await addThroughForm(page, "Apple");
  await expect(page.getByTestId("status")).toHaveText('Added "Apple"');
  await expect(page.getByTestId("item-count")).toHaveText("Total: 1 item");
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-count", "1");
});

test("a count of 1234 shows with a thousands separator", async ({ page, request }) => {
  test.setTimeout(120000);
  await clearItems(request);
  const names = Array.from({ length: 1234 }, (_, i) => `Bulk ${i + 1}`);
  for (let i = 0; i < names.length; i += 50) {
    const batch = names.slice(i, i + 50);
    const statuses = await Promise.all(
      batch.map(async (name) => (await request.post(`${apiUrl}/api/items`, { data: { name } })).status()),
    );
    expect(statuses.every((s) => s === 201)).toBe(true);
  }
  expect(await apiCount(request)).toEqual({ count: 1234 });
  page = wrap(page);
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("item-count")).toHaveText("Total: 1,234 items");
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-count", "1234");
});

async function expectUnavailableFor(page: Page, count: number): Promise<void> {
  await page.route("**/api/items/count", (route) => route.fulfill({ json: { count } }));
  page = wrap(page);
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("item-count")).toHaveText("Total: unavailable");
}

test("a count answer of 2.5 shows the count line as unavailable", async ({ page }) => {
  await expectUnavailableFor(page, 2.5);
});

test("a count answer of -1 shows the count line as unavailable", async ({ page }) => {
  await expectUnavailableFor(page, -1);
});

test("see the item count in words while adding items", async ({ page, request }) => {
  await clearItems(request);
  page = wrap(page);
  const count = page.getByTestId("item-count");
  const list = page.getByTestId("item-list");
  const listed = list.getByRole("listitem");

  await test.step("1. open the items page with an empty store", async () => {
    await page.goto(`${uiUrl}/`);
    await expect.soft(count).toHaveText("Total: No items");
    await expect.soft(count).toHaveAttribute("data-state", "ok");
    await expect.soft(count).toHaveAttribute("data-count", "0");
    await expect.soft(page.getByTestId("empty-state")).toBeVisible();
    await expect.soft(page.getByTestId("empty-state")).toHaveText("No items yet.");
    await expect.soft(listed).toHaveCount(0);
  });

  await test.step("2. add Apple through the form", async () => {
    await addThroughForm(page, "Apple");
    await expect.soft(page.getByTestId("status")).toHaveText('Added "Apple"');
    await expect.soft(listed).toHaveText(["Apple"]);
    await expect.soft(count).toHaveText("Total: 1 item");
    await expect.soft(page.getByTestId("empty-state")).toBeHidden();
    await expect.soft(page.getByTestId("item-name-input")).toHaveValue("");
  });

  await test.step("3. add Banana through the form", async () => {
    await addThroughForm(page, "Banana");
    await expect.soft(page.getByTestId("status")).toHaveText('Added "Banana"');
    await expect.soft(listed).toHaveText(["Apple", "Banana"]);
    await expect.soft(count).toHaveText("Total: 2 items");
    await expect.soft(count).toHaveAttribute("data-count", "2");
  });

  await test.step("4. reload the page", async () => {
    await page.reload();
    await expect.soft(page.getByRole("heading", { name: "Items" })).toBeVisible();
    await expect.soft(count).toHaveText("Total: 2 items");
    await expect.soft(count).toHaveAttribute("data-state", "ok");
    await expect.soft(count).toHaveAttribute("data-count", "2");
    await expect.soft(listed).toHaveText(["Apple", "Banana"]);
    await expect.soft(page.getByTestId("empty-state")).toBeHidden();
    await expect.soft(page.getByTestId("status")).toHaveText("");
  });
});
