// Items page (e2e-frontend) against the e2e-api list: EWA-6 AC1-AC3, pasted requirement AC1.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext, Page } from "@playwright/test";

const FRONTEND_URL = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";
const API_URL = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const uniqueName = (label: string) => `TB ${label} ${runId}`;
const created: string[] = [];

async function seed(request: APIRequestContext, names: string[]) {
  for (const name of names) {
    const res = await request.post(`${FRONTEND_URL}/api/items`, { data: { name } });
    expect(res.status()).toBe(201);
    created.push(name);
  }
}

async function openItemsPage(page: Page) {
  await page.goto(`${FRONTEND_URL}/`);
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", /\d+/);
  await expect(page.getByTestId("status")).toHaveText("");
}

const entry = (page: Page, name: string) =>
  page.getByTestId("item-list").getByTestId("item").filter({ hasText: name });

test.afterAll(async ({ request }) => {
  const res = await request.get(`${API_URL}/api/items?limit=100`);
  const pages: { id: string; name: string }[] = [];
  for (let offset = 0; ; offset += 100) {
    const r = offset === 0 ? res : await request.get(`${API_URL}/api/items?limit=100&offset=${offset}`);
    const batch = await r.json();
    pages.push(...batch);
    if (batch.length < 100) break;
  }
  for (const item of pages.filter((i) => created.includes(i.name))) {
    await request.delete(`${API_URL}/api/items/${item.id}`);
  }
});

test.describe("Items page", () => {
  test("shows one entry per saved item, each with its name - EWA-6 AC2", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const names = [uniqueName("show-a"), uniqueName("show-b"), uniqueName("show-c")];
    await seed(request, names);
    await openItemsPage(page);
    for (const name of names) {
      await expect.soft(entry(page, name), `entry for ${name}`).toHaveCount(1);
    }
    const count = (await (await request.get(`${FRONTEND_URL}/api/items/count`)).json()).count;
    await expect(page.getByTestId("item")).toHaveCount(count);
  });

  test("Total items equals the number of list entries - EWA-6 AC2", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    await seed(request, [uniqueName("count-a"), uniqueName("count-b"), uniqueName("count-c")]);
    await openItemsPage(page);
    const shown = await page.getByTestId("item-count").getAttribute("data-count");
    await expect(page.getByTestId("item")).toHaveCount(Number(shown));
  });

  test("an item added through the form appears without a reload - EWA-6 AC3", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("added");
    await openItemsPage(page);
    const before = await page.getByTestId("item").count();
    let navigations = 0;
    page.on("framenavigated", (f) => { if (f === page.mainFrame()) navigations += 1; });

    await page.getByTestId("item-name-input").fill(name);
    const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await page.getByTestId("add-item-submit").click();
    const response = await responsePromise;
    created.push(name);
    checkRequestPayload(response.request().postDataJSON(), { name });
    expect(response.status()).toBe(201);

    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    expect(navigations).toBe(0);
    await expect.soft(entry(page, name)).toHaveCount(1);
    await expect.soft(page.getByTestId("item")).toHaveCount(before + 1);
    const shown = await page.getByTestId("item-count").getAttribute("data-count");
    await expect(page.getByTestId("item")).toHaveCount(Number(shown));
  });

  test("lists the saved items by name in creation order in a real browser - pasted requirement AC1", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const names = [uniqueName("order-a"), uniqueName("order-b"), uniqueName("order-c")];
    await seed(request, names);
    await openItemsPage(page);
    const shownSeeded = page.getByTestId("item").filter({ hasText: `order-` }).filter({ hasText: runId });
    await expect(shownSeeded).toHaveText(names);
  });

  test("the item just added is listed, not trimmed as the newest", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("newest");
    await openItemsPage(page);
    await page.getByTestId("item-name-input").fill(name);
    await page.getByTestId("add-item-submit").click();
    created.push(name);
    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect(entry(page, name)).toHaveCount(1);
  });

  test("user sees every saved item, then adds one through the form", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const names = [uniqueName("journey-a"), uniqueName("journey-b"), uniqueName("journey-c")];
    const added = uniqueName("journey-added");
    await seed(request, names);

    await test.step("1. open the Items page after saving items through the API", async () => {
      await openItemsPage(page);
      const seededShown = page.getByTestId("item").filter({ hasText: "journey-" }).filter({ hasText: runId });
      await expect.soft(seededShown).toHaveText(names);
      const shown = await page.getByTestId("item-count").getAttribute("data-count");
      await expect.soft(page.getByTestId("item")).toHaveCount(Number(shown));
    });

    await test.step("2. add a new item through the form", async () => {
      const before = await page.getByTestId("item").count();
      await page.getByTestId("item-name-input").fill(added);
      const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
      await page.getByTestId("add-item-submit").click();
      const response = await responsePromise;
      created.push(added);
      checkRequestPayload(response.request().postDataJSON(), { name: added });
      await expect(page.getByTestId("status")).toHaveText(`Added "${added}"`);
      await expect.soft(entry(page, added)).toHaveCount(1);
      await expect.soft(page.getByTestId("item")).toHaveCount(before + 1);
      const shown = await page.getByTestId("item-count").getAttribute("data-count");
      await expect(page.getByTestId("item")).toHaveCount(Number(shown));
    });
  });
});
