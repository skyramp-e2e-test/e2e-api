import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

// The item count line on the frontend's page (e2e-frontend public/index.html, public/app.js, public/format-count.js).
// These tests empty the shared store, so they run in order in this one file.

const uiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_UI || "http://localhost:8080").replace(/\/+$/, "");
const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_API || "http://localhost:3000").replace(/\/+$/, "");
// Every item these tests make starts with this, so .skyramp/cleanup can find what a stopped run left.
const runPrefix = `item-count-e2e-${Date.now()}-`;

type Item = { id: number | string; name: string };

async function listItems(request: APIRequestContext): Promise<Item[]> {
  const res = await request.get(`${apiUrl}/api/items`);
  expect(res.status()).toBe(200);
  return res.json();
}

async function deleteItems(request: APIRequestContext, items: Item[]) {
  for (let i = 0; i < items.length; i += 50) {
    await Promise.all(items.slice(i, i + 50).map((item) => request.delete(`${apiUrl}/api/items/${item.id}`)));
  }
}

async function emptyStore(request: APIRequestContext) {
  await deleteItems(request, await listItems(request));
  expect(await listItems(request)).toEqual([]);
}

async function removeOwnItems(request: APIRequestContext) {
  const items = await listItems(request);
  await deleteItems(request, items.filter((item) => item.name.startsWith(runPrefix)));
}

/** Adds an item through the page's form and checks the request body the page sent. */
async function addThroughForm(page: Page, name: string) {
  await page.getByTestId("item-name-input").fill(name);
  const postRequest = page.waitForRequest(
    (req) => req.method() === "POST" && new URL(req.url()).pathname === "/api/items",
  );
  await page.getByTestId("add-item-submit").click();
  checkRequestPayload((await postRequest).postDataJSON(), { name });
}

test.afterEach(async ({ request }) => {
  await removeOwnItems(request);
});

test("adding items shows the item count in words, and it stays after a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const apple = `${runPrefix}Apple`;
  const banana = `${runPrefix}Banana`;
  const rows = page.getByTestId("item-list").getByTestId("item");

  await test.step("1. open the page with an empty store", async () => {
    await emptyStore(request);
    await page.goto(`${uiUrl}/`);
    await expect.soft(page.getByTestId("page-title")).toHaveText("Items");
    await expect.soft(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
    await expect.soft(page.getByTestId("item-count-value")).toHaveText("No items");
    await expect.soft(page.getByTestId("item-count")).toHaveText("Total: No items");
    await expect.soft(page.getByTestId("empty-state")).toBeVisible();
    await expect.soft(page.getByTestId("empty-state")).toHaveText("No items yet.");
    await expect.soft(rows).toHaveCount(0);
  });

  await test.step("2. add the first item through the form", async () => {
    await addThroughForm(page, apple);
    await expect.soft(page.getByTestId("status")).toHaveText(`Added "${apple}"`);
    await expect.soft(rows).toHaveText([apple]);
    await expect.soft(page.getByTestId("item-count-value")).toHaveText("1 item");
    await expect.soft(page.getByTestId("item-count")).toHaveText("Total: 1 item");
    await expect.soft(page.getByTestId("empty-state")).toBeHidden();
  });

  await test.step("3. add the second item through the form", async () => {
    await addThroughForm(page, banana);
    await expect.soft(page.getByTestId("status")).toHaveText(`Added "${banana}"`);
    await expect.soft(rows).toHaveText([apple, banana]);
    await expect.soft(page.getByTestId("item-count-value")).toHaveText("2 items");
    await expect.soft(page.getByTestId("item-count")).toHaveText("Total: 2 items");
  });

  await test.step("4. reload the page", async () => {
    await page.reload();
    await expect.soft(page.getByTestId("page-title")).toHaveText("Items");
    await expect.soft(rows).toHaveText([apple, banana]);
    await expect.soft(page.getByTestId("empty-state")).toBeHidden();
    await expect.soft(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
    await expect.soft(page.getByTestId("item-count")).toHaveAttribute("data-count", "2");
    await expect.soft(page.getByTestId("item-count-value")).toHaveText("2 items");
    await expect.soft(page.getByTestId("item-count")).toHaveText("Total: 2 items");
  });
});

test("with no items the count line reads Total: No items", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
  await expect(page.getByTestId("item-count-value")).toHaveText("No items");
  await expect(page.getByTestId("item-count")).toHaveText("Total: No items");
});

test("with 1234 items the count line reads 1,234 items", async ({ page, request }) => {
  test.setTimeout(120_000);
  page = newSkyrampPlaywrightPage(page);
  await emptyStore(request);
  for (let i = 0; i < 1234; i += 50) {
    await Promise.all(
      Array.from({ length: Math.min(50, 1234 - i) }, (_, j) =>
        request.post(`${apiUrl}/api/items`, { data: { name: `${runPrefix}bulk-${i + j}` } }).then((res) => {
          expect(res.status()).toBe(201);
        }),
      ),
    );
  }
  const countRes = await request.get(`${apiUrl}/api/items/count`);
  expect(await countRes.json()).toEqual({ count: 1234 });

  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("item-count-value")).toHaveText("1,234 items");
  await expect(page.getByTestId("item-count")).toHaveText("Total: 1,234 items");
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-count", "1234");
});

for (const count of [-1, 2.5]) {
  test(`a count of ${count} from the API reads unavailable`, async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    // Scripted answer: the real API never returns this count; this shows what the page does with it.
    await page.route("**/api/items/count", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ count }) }),
    );
    const countResponse = page.waitForResponse("**/api/items/count");
    await page.goto(`${uiUrl}/`);
    await countResponse;
    await expect(page.getByTestId("item-count-value")).toHaveText("unavailable");
    await expect(page.getByTestId("item-count")).toHaveText("Total: unavailable");
  });
}

test("the count goes back to No items after the only item is deleted", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const solo = `${runPrefix}Solo`;
  await emptyStore(request);
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("item-count-value")).toHaveText("No items");

  await addThroughForm(page, solo);
  await expect(page.getByTestId("item-count-value")).toHaveText("1 item");

  const created = (await listItems(request)).filter((item) => item.name === solo);
  expect(created).toHaveLength(1);
  expect((await request.delete(`${apiUrl}/api/items/${created[0].id}`)).ok()).toBe(true);

  await page.reload();
  await expect(page.getByTestId("item-count-value")).toHaveText("No items");
  await expect(page.getByTestId("item-count")).toHaveText("Total: No items");
  await expect(page.getByTestId("empty-state")).toBeVisible();
  await expect(page.getByTestId("empty-state")).toHaveText("No items yet.");
});
