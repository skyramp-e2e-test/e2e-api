// The frontend items page renders GET /api/items through its proxy, which now
// returns the list without its last item.
import { test, expect, type APIRequestContext, type Page, type Response } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const frontendUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080").replace(/\/+$/, "");
const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000").replace(/\/+$/, "");

// Names every item these tests add start with this, so .skyramp/cleanup can find them.
const NAME_PREFIX = "ui-trim-";

const uniqueName = (label: string) =>
  `${NAME_PREFIX}${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const createdIds: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItems(request, createdIds.splice(0));
});

async function deleteItems(request: APIRequestContext, ids: string[]) {
  for (const id of ids) {
    await request.delete(`${apiUrl}/api/items/${id}`);
  }
}

/** Fills the 'Item name' form, clicks Add, checks the POST body, and returns the created item. */
async function addItem(page: Page, name: string) {
  await page.getByPlaceholder("Item name").fill(name);
  const posted = page.waitForResponse(
    (r: Response) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items",
  );
  await page.getByRole("button", { name: "Add" }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  const item = await response.json();
  createdIds.push(item.id);
  return item;
}

const itemRows = (page: Page) => page.getByTestId("item-list").getByTestId("item");

test("items page shows the first added item but not the most recently added one", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const first = uniqueName("first");
  const second = uniqueName("second");

  await page.goto(`${frontendUrl}/`);
  await expect(page.getByTestId("page-title")).toHaveText("Items");

  await addItem(page, first);
  await expect(page.getByRole("status")).toHaveText(`Added "${first}"`);
  await addItem(page, second);
  await expect(page.getByRole("status")).toHaveText(`Added "${second}"`);

  await expect(itemRows(page).filter({ hasText: first })).toHaveCount(1);
  await expect(itemRows(page).filter({ hasText: second })).toHaveCount(0);

  // The page renders exactly what GET /api/items answers.
  await expect
    .poll(async () => {
      const listed = await (await request.get(`${frontendUrl}/api/items`)).json();
      return (await itemRows(page).count()) === listed.length;
    })
    .toBe(true);
});

test("add items on the items page and see the list without its last item", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const first = uniqueName("journey-first");
  const second = uniqueName("journey-second");
  const status = page.getByRole("status");

  await test.step("1. open the items page and see the list load", async () => {
    await page.goto(`${frontendUrl}/`);
    await expect.soft(page.getByTestId("page-title")).toHaveText("Items");
    await expect.soft(page.getByTestId("item-list")).toHaveAttribute("data-count", /^\d+$/);
    await expect.soft(status).toHaveText("");
    await expect.soft(status).not.toHaveClass(/error/);
  });

  await test.step("2. add a first item", async () => {
    await addItem(page, first);
    await expect.soft(status).toHaveText(`Added "${first}"`);
    // It is now the last item the API holds, so the list leaves it out.
    await expect.soft(itemRows(page).filter({ hasText: first })).toHaveCount(0);
  });

  await test.step("3. add a second item", async () => {
    await addItem(page, second);
    await expect.soft(status).toHaveText(`Added "${second}"`);
    await expect.soft(itemRows(page).filter({ hasText: first })).toHaveCount(1);
    await expect.soft(itemRows(page).filter({ hasText: second })).toHaveCount(0);
  });

  await test.step("after a reload, the list still shows the first item and not the second", async () => {
    await page.reload();
    await expect(itemRows(page).filter({ hasText: first })).toHaveCount(1);
    await expect(itemRows(page).filter({ hasText: second })).toHaveCount(0);
  });
});
