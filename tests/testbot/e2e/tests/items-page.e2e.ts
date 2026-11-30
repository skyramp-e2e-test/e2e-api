// Browser tests of the Items page (e2e-frontend) against the running API, for EWA-6 AC1-AC3.
import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const pageUrl = process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

const unique = (label: string) => `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function createItem(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return res.json();
}

async function deleteItemsNamed(request: APIRequestContext, names: string[]) {
  for (const name of names) {
    const res = await request.get(`${apiUrl}/api/items?limit=100&q=${encodeURIComponent(name)}`);
    if (!res.ok()) continue;
    for (const item of await res.json()) {
      if (item.name === name) await request.delete(`${apiUrl}/api/items/${item.id}`);
    }
  }
}

async function deleteAllItems(request: APIRequestContext) {
  for (;;) {
    const res = await request.get(`${apiUrl}/api/items?limit=100`);
    const items = await res.json();
    if (items.length === 0) return;
    for (const item of items) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

async function openItemsPage(page: Page) {
  await page.goto(`${pageUrl}/`);
  await expect(page.getByTestId("status")).toHaveText("");
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", /\d+/);
}

const entries = (page: Page) => page.getByTestId("item-list").getByTestId("item");

test.describe("Items page", () => {
  let made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made);
  });

  // EWA-6 AC2
  test("shows one entry per saved item, including the most recently saved one", async ({ page: rawPage, request }) => {
    const page = newSkyrampPlaywrightPage(rawPage);
    made = [unique("page-a"), unique("page-b"), unique("page-c")];
    for (const name of made) await createItem(request, name);

    await openItemsPage(page);
    for (const name of made) {
      await expect(entries(page).filter({ hasText: name }), `entry for ${name}`).toHaveCount(1);
    }
    const countText = await page.getByTestId("item-count-value").innerText();
    await expect(entries(page)).toHaveCount(Number(countText));
  });

  // EWA-6 AC3
  test("an item added through the form appears in the list without a reload", async ({ page: rawPage }) => {
    const page = newSkyrampPlaywrightPage(rawPage);
    const name = unique("form-add");
    made = [name];

    await openItemsPage(page);
    const before = await entries(page).count();
    let navigated = false;
    page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) navigated = true; });

    await page.getByTestId("item-name-input").fill(name);
    const postPromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await page.getByTestId("add-item-submit").click();
    const post = await postPromise;
    checkRequestPayload(post.request().postDataJSON(), { name });
    expect(post.status()).toBe(201);

    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect(page.getByTestId("status")).toHaveAttribute("data-state", "ok");
    await expect(entries(page).filter({ hasText: name })).toHaveCount(1);
    await expect(entries(page)).toHaveCount(before + 1);
    expect(navigated).toBe(false);
  });
});

test.describe("Items page with exactly one saved item", () => {
  let name = "";

  test.afterEach(async ({ request }) => {
    if (name) await deleteItemsNamed(request, [name]);
  });

  // EWA-6 AC2
  test("shows that one entry and not the empty state", async ({ page: rawPage, request }) => {
    const page = newSkyrampPlaywrightPage(rawPage);
    await deleteAllItems(request);
    name = unique("only-one");
    await createItem(request, name);

    await openItemsPage(page);
    await expect(entries(page)).toHaveCount(1);
    await expect(entries(page)).toHaveText([name]);
    await expect(page.getByTestId("empty-state")).toBeHidden();
  });
});

test.describe("Items page journey", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made);
  });

  // EWA-6 AC2, EWA-6 AC3
  test("see every item on the Items page, then add one and see it appear", async ({ page: rawPage, request }) => {
    const page = newSkyrampPlaywrightPage(rawPage);
    const seeded = [unique("journey-a"), unique("journey-b"), unique("journey-c")];
    made.push(...seeded);
    for (const name of seeded) await createItem(request, name);

    await test.step("1. open the Items page and see one entry per saved item", async () => {
      await openItemsPage(page);
      for (const name of seeded) {
        await expect.soft(entries(page).filter({ hasText: name }), `entry for ${name}`).toHaveCount(1);
      }
      const countText = await page.getByTestId("item-count-value").innerText();
      await expect.soft(entries(page)).toHaveCount(Number(countText));
    });

    const added = unique("journey-add");
    made.push(added);
    await test.step("2. add an item through the form and see it appear without a reload", async () => {
      await page.getByTestId("item-name-input").fill(added);
      const postPromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
      await page.getByTestId("add-item-submit").click();
      checkRequestPayload((await postPromise).request().postDataJSON(), { name: added });
      await expect.soft(page.getByTestId("status")).toHaveText(`Added "${added}"`);
      await expect.soft(entries(page).filter({ hasText: added })).toHaveCount(1);
    });

    await test.step("outcome: every saved item, including the new one, is listed and the list length equals Total items", async () => {
      for (const name of [...seeded, added]) {
        await expect.soft(entries(page).filter({ hasText: name }), `entry for ${name}`).toHaveCount(1);
      }
      const countText = await page.getByTestId("item-count-value").innerText();
      await expect.soft(entries(page)).toHaveCount(Number(countText));
    });
  });
});
