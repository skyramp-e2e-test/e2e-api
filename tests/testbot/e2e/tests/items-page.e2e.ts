import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";

// Items page (e2e-frontend /) against the running e2e-api. EWA-6 AC1-AC3, pasted text AC1.
const API_URL = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";
const UI_URL =
  process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";

type Item = { id: number | string; name: string };

const unique = (label: string) => `${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

async function createItem(request: APIRequestContext, name: string): Promise<Item> {
  const res = await request.post(`${API_URL}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return res.json();
}

// Reads every saved item with an explicit limit, which the list endpoint pages without dropping one.
async function allItems(request: APIRequestContext): Promise<Item[]> {
  const out: Item[] = [];
  for (let offset = 0; ; offset += 100) {
    const res = await request.get(`${API_URL}/api/items?limit=100&offset=${offset}`);
    expect(res.status()).toBe(200);
    const page: Item[] = await res.json();
    out.push(...page);
    if (page.length < 100) return out;
  }
}

async function apiCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${API_URL}/api/items/count`);
  expect(res.status()).toBe(200);
  return (await res.json()).count;
}

async function deleteByNames(request: APIRequestContext, names: string[]) {
  for (const item of await allItems(request)) {
    if (names.includes(item.name)) await request.delete(`${API_URL}/api/items/${item.id}`);
  }
}

async function openItemsPage(page: Page) {
  await page.goto(`${UI_URL}/`);
  await expect(page.getByTestId("page-title")).toHaveText("Items");
  await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
  await expect(page.getByTestId("status")).toHaveText("");
}

const entries = (page: Page) => page.getByTestId("item-list").getByTestId("item");

test.describe("Items page", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteByNames(request, made.splice(0));
  });

  test("lists every item saved through the API, the last-saved included, one entry each", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const names = [unique("list-a"), unique("list-b"), unique("list-c")];
    made.push(...names);
    for (const n of names) await createItem(request, n);

    await openItemsPage(page);
    for (const n of names) {
      await expect(entries(page).filter({ hasText: n }), `entry for ${n}`).toHaveCount(1);
    }
    const total = await apiCount(request);
    await expect(page.getByTestId("item-count-value")).toHaveText(String(total));
    await expect(entries(page)).toHaveCount(total);
    await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", String(total));
    await expect(page.getByTestId("empty-state")).toBeHidden();
  });

  test("shows the single saved item instead of the empty state", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    for (const item of await allItems(request)) await request.delete(`${API_URL}/api/items/${item.id}`);
    expect(await apiCount(request)).toBe(0);
    const name = unique("only");
    made.push(name);
    await createItem(request, name);

    await openItemsPage(page);
    await expect(page.getByTestId("item-count-value")).toHaveText("1");
    await expect(entries(page)).toHaveCount(1);
    await expect(entries(page)).toHaveText([name]);
    await expect(page.getByTestId("empty-state")).toBeHidden();
  });

  test("adds an item through the form and shows it without a reload", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    // A seeded item makes sure the list is not empty before the add.
    const seed = unique("before-add");
    made.push(seed);
    await createItem(request, seed);
    await openItemsPage(page);
    const before = await entries(page).count();

    let navigations = 0;
    page.on("framenavigated", (f) => {
      if (f === page.mainFrame()) navigations += 1;
    });
    await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));

    const name = unique("added");
    made.push(name);
    await page.getByTestId("item-name-input").fill(name);
    const posted = page.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname === "/api/items");
    await page.getByTestId("add-item-submit").click();
    expect((await posted).postDataJSON()).toEqual({ name });

    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect(page.getByTestId("status")).toHaveAttribute("data-state", "ok");
    await expect(page.getByTestId("item-name-input")).toHaveValue("");
    await expect(entries(page).filter({ hasText: name })).toHaveCount(1);
    await expect(entries(page)).toHaveCount(before + 1);
    expect(navigations).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
  });

  test("shows the names the API saved, and adds a new one through the form, end to end", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const names = [unique("j-a"), unique("j-b"), unique("j-c")];
    made.push(...names);
    for (const n of names) await createItem(request, n);
    const added = unique("j-added");
    made.push(added);

    await test.step("1. open the Items page and see every saved item", async () => {
      await openItemsPage(page);
      const saved = (await allItems(request)).map((i) => i.name);
      const total = await apiCount(request);
      await expect.soft(entries(page)).toHaveText(saved);
      for (const n of names) await expect.soft(entries(page).filter({ hasText: n })).toHaveCount(1);
      await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(total));
      await expect.soft(entries(page)).toHaveCount(total);
    });

    await test.step("2. add a new item through the form", async () => {
      const before = await entries(page).count();
      await page.getByTestId("item-name-input").fill(added);
      const posted = page.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname === "/api/items");
      await page.getByTestId("add-item-submit").click();
      expect.soft((await posted).postDataJSON()).toEqual({ name: added });
      await expect.soft(page.getByTestId("status")).toHaveText(`Added "${added}"`);
      await expect.soft(entries(page).filter({ hasText: added })).toHaveCount(1);
      await expect.soft(entries(page)).toHaveCount(before + 1);
    });

    await test.step("outcome: after a reload the list holds every saved item and matches Total items", async () => {
      await openItemsPage(page);
      const total = await apiCount(request);
      for (const n of [...names, added]) await expect(entries(page).filter({ hasText: n })).toHaveCount(1);
      await expect(page.getByTestId("item-count-value")).toHaveText(String(total));
      await expect(entries(page)).toHaveCount(total);
    });
  });
});
