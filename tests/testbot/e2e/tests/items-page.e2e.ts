// Items page (e2e-frontend, unchanged) against GET /api/items: every stored item is listed,
// including one just added, and the rows agree with the count the page shows.
// Drafted with the Skyramp walk helper, then extended.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext, Page } from "@playwright/test";

const uiBaseUrl = (
  process.env.SKYRAMP_TEST_SERVICE_URL_UI ||
  process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND ||
  "http://localhost:8080"
).replace(/\/+$/, "");
const apiBaseUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000").replace(/\/+$/, "");

const uniqueName = (label: string) => `${label} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

const countEl = (page: Page) => page.getByTestId("item-count");
const rows = (page: Page) => page.getByTestId("item-list").getByTestId("item");
const rowNamed = (page: Page, name: string) => rows(page).filter({ hasText: name });

// Waits until the page has loaded both the count and the list, then checks they agree.
async function expectRowsMatchCount(page: Page) {
  await expect(countEl(page)).toHaveAttribute("data-state", "ok");
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", /^\d+$/);
  const count = Number(await countEl(page).getAttribute("data-count"));
  await expect(rows(page)).toHaveCount(count);
}

const createdIds: string[] = [];

async function seedItem(request: APIRequestContext, name: string) {
  const res = await request.post(`${apiBaseUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  createdIds.push(body.id);
  return body;
}

async function addThroughForm(page: Page, name: string) {
  await page.getByTestId("item-name-input").fill(name);
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Add" }).click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  createdIds.push((await response.json()).id);
}

test.use({ viewport: { width: 1280, height: 900 } });

test.afterEach(async ({ request }) => {
  while (createdIds.length) {
    await request.delete(`${apiBaseUrl}/api/items/${createdIds.pop()}`);
  }
});

test("an item added through the form is listed with the Added status", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Added via form");

  await page.goto(`${uiBaseUrl}/`);
  await expect(countEl(page)).toHaveAttribute("data-state", "ok");
  await addThroughForm(page, name);

  await expect(page.getByRole("status")).toHaveText(`Added "${name}"`);
  await expect(rowNamed(page, name)).toHaveCount(1);
  await expect(rowNamed(page, name)).toHaveText(name);
  await expectRowsMatchCount(page);
});

test("the count shown equals the number of rows listed", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seedItem(request, uniqueName("Seeded one"));
  await seedItem(request, uniqueName("Seeded two"));

  await page.goto(`${uiBaseUrl}/`);
  await expectRowsMatchCount(page);
});

test("add an item and see it in the list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Journey item");

  await test.step("1. open the items page: count equals the number of rows", async () => {
    await page.goto(`${uiBaseUrl}/`);
    await expect.soft(page.getByTestId("page-title")).toHaveText("Items");
    await expectRowsMatchCount(page).catch((e) => expect.soft(e, "rows match count on open").toBeUndefined());
  });

  await test.step("2. add a unique name: Added status and a row with that name", async () => {
    await addThroughForm(page, name);
    await expect.soft(page.getByRole("status")).toHaveText(`Added "${name}"`);
    await expect.soft(rowNamed(page, name)).toHaveCount(1);
  });

  await test.step("outcome after reload: the item is still listed and rows match the count", async () => {
    await page.reload();
    await expect.soft(rowNamed(page, name)).toHaveCount(1);
    await expectRowsMatchCount(page).catch((e) => expect.soft(e, "rows match count after reload").toBeUndefined());
  });
});
