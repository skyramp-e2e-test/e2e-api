// Items page (e2e-frontend) against the running e2e-api: EWA-6 AC1-AC3, Pasted text AC1.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext, Page } from "@playwright/test";

const uiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || process.env.SKYRAMP_TEST_SERVICE_URL_UI || "http://localhost:8080").replace(/\/+$/, "");
const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000").replace(/\/+$/, "");

const PREFIX = "testbot-items-page-";
const unique = (label: string) => `${PREFIX}${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

let created: string[] = [];

async function seed(request: APIRequestContext, names: string[]) {
  for (const name of names) {
    const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
    expect(res.status()).toBe(201);
    created.push((await res.json()).id);
  }
}

async function apiCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl}/api/items/count`);
  expect(res.status()).toBe(200);
  return (await res.json()).count;
}

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("status")).toHaveText("");
}

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

test.afterEach(async ({ request }) => {
  for (const id of created) await request.delete(`${apiUrl}/api/items/${id}`);
  created = [];
});

test("lists every saved item, the last-created one included, and matches the API count", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [unique("first"), unique("second"), unique("last")];
  await seed(request, names);
  const count = await apiCount(request);
  await openItemsPage(page);
  const entries = page.getByTestId("item-list").getByTestId("item");
  for (const name of names) {
    await expect(entries.filter({ hasText: name })).toHaveCount(1);
  }
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", String(count));
  await expect(entries).toHaveCount(count);
});

test("shows as many list entries as the Total items count", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seed(request, [unique("total-a"), unique("total-b")]);
  await openItemsPage(page);
  const total = page.getByTestId("item-count");
  await expect(total).toHaveAttribute("data-count", /^\d+$/);
  const totalCount = await total.getAttribute("data-count");
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", totalCount as string);
});

test("shows an item added through the form without a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seed(request, [unique("existing")]);
  await openItemsPage(page);
  const list = page.getByTestId("item-list");
  const before = Number(await list.getAttribute("data-count"));
  const name = unique("added");
  let navigated = false;
  page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) navigated = true; });
  await page.getByTestId("item-name-input").fill(name);
  await expect(page.getByTestId("item-name-input")).toHaveValue(name);
  const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByTestId("add-item-submit").click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  created.push((await response.json()).id);
  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  await expect(list.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
  await expect(list).toHaveAttribute("data-count", String(before + 1));
  expect(navigated).toBe(false);
});

test("journey: open the Items page and see every saved item", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [unique("j1-a"), unique("j1-b"), unique("j1-last")];
  await seed(request, names);
  await test.step("1. open the Items page", async () => {
    await page.goto(`${uiUrl}/`);
    await expect.soft(page.getByTestId("status")).toHaveText("");
  });
  await test.step("2. read the item list and Total items", async () => {
    const entries = page.getByTestId("item-list").getByTestId("item");
    for (const name of names) {
      await expect.soft(entries.filter({ hasText: name })).toHaveCount(1);
    }
    const totalCount = await page.getByTestId("item-count").getAttribute("data-count");
    await expect.soft(page.getByTestId("item-list")).toHaveAttribute("data-count", String(totalCount));
  });
});

test("journey: add a new item through the form", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await seed(request, [unique("j2-existing")]);
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("status")).toHaveText("");
  const list = page.getByTestId("item-list");
  const before = Number(await list.getAttribute("data-count"));
  const name = unique("j2-added");
  await test.step("1. type a unique name", async () => {
    await page.getByTestId("item-name-input").fill(name);
    await expect.soft(page.getByTestId("item-name-input")).toHaveValue(name);
  });
  await test.step("2. click Add", async () => {
    const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await page.getByTestId("add-item-submit").click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name });
    created.push((await response.json()).id);
    await expect.soft(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect.soft(list.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
    await expect.soft(list).toHaveAttribute("data-count", String(before + 1));
    const totalCount = await page.getByTestId("item-count").getAttribute("data-count");
    await expect.soft(list).toHaveAttribute("data-count", String(totalCount));
  });
});
