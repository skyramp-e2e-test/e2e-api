// Items page (EWA-6 AC2, AC3): every saved item is listed by name, and an added item appears without a reload.
import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must give the address of the app under test`);
  return value;
}

const UI_URL = requireEnv("SKYRAMP_TEST_SERVICE_URL_UI");
const API_URL = requireEnv("SKYRAMP_TEST_SERVICE_URL_E2E_API");

type Item = { id: string; name: string };

const uniqueName = (label: string) => `ewa6-ui-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function createItem(request: APIRequestContext, name: string): Promise<Item> {
  const res = await request.post(`${API_URL}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return res.json();
}

async function deleteItemsNamed(request: APIRequestContext, names: string[]) {
  for (const name of names) {
    const res = await request.get(`${API_URL}/api/items?q=${encodeURIComponent(name)}&limit=100`);
    if (!res.ok()) continue;
    for (const item of (await res.json()) as Item[]) {
      if (item.name === name) await request.delete(`${API_URL}/api/items/${item.id}`);
    }
  }
}

async function savedCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${API_URL}/api/items/count`);
  expect(res.status()).toBe(200);
  return (await res.json()).count;
}

async function openItemsPage(page: Page) {
  await page.goto(`${UI_URL}/`);
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", /^\d+$/);
  await expect(page.getByTestId("status")).toHaveText("");
}

const entryNamed = (page: Page, name: string) => page.getByTestId("item").filter({ hasText: name });

test.describe("Items page", () => {
  const created: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, created.splice(0));
  });

  test("shows one entry per saved item, each with its name", async ({ page: rawPage, request }) => {
    const page = newSkyrampPlaywrightPage(rawPage);
    const names = [1, 2, 3].map((n) => uniqueName(`list${n}`));
    created.push(...names);
    for (const name of names) await createItem(request, name);
    const count = await savedCount(request);

    await openItemsPage(page);

    for (const name of names) {
      await expect.soft(entryNamed(page, name)).toHaveText(name);
    }
    await expect.soft(page.getByTestId("item-count")).toHaveAttribute("data-count", String(count));
    await expect(page.getByTestId("item")).toHaveCount(count);
  });

  test("shows an added item without a reload", async ({ page: rawPage }) => {
    const page = newSkyrampPlaywrightPage(rawPage);
    const name = uniqueName("add");
    created.push(name);

    await openItemsPage(page);
    const before = await page.getByTestId("item").count();
    const url = page.url();
    let navigations = 0;
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) navigations += 1;
    });

    await page.getByTestId("item-name-input").fill(name);
    const postPromise = page.waitForRequest((r) => r.method() === "POST" && r.url().includes("/api/items"));
    await page.getByTestId("add-item-submit").click();
    checkRequestPayload((await postPromise).postDataJSON(), { name });

    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect.soft(entryNamed(page, name)).toHaveText(name);
    await expect.soft(page.getByTestId("item")).toHaveCount(before + 1);
    expect(page.url()).toBe(url);
    expect(navigations).toBe(0);
  });

  test("user sees every saved item and the one they add, without reloading", async ({ page: rawPage, request }) => {
    const page = newSkyrampPlaywrightPage(rawPage);
    const seeded = [1, 2].map((n) => uniqueName(`journey${n}`));
    const added = uniqueName("journey-add");
    created.push(...seeded, added);
    for (const name of seeded) await createItem(request, name);
    let before = 0;

    await test.step("1. open the Items page with items saved", async () => {
      const count = await savedCount(request);
      await openItemsPage(page);
      for (const name of seeded) await expect.soft(entryNamed(page, name)).toHaveText(name);
      await expect.soft(page.getByTestId("item-count")).toHaveAttribute("data-count", String(count));
      await expect.soft(page.getByTestId("item")).toHaveCount(count);
      before = await page.getByTestId("item").count();
    });

    await test.step("2. add a new item through the form", async () => {
      const url = page.url();
      await page.getByTestId("item-name-input").fill(added);
      const postPromise = page.waitForRequest((r) => r.method() === "POST" && r.url().includes("/api/items"));
      await page.getByTestId("add-item-submit").click();
      checkRequestPayload((await postPromise).postDataJSON(), { name: added });
      await expect.soft(page.getByTestId("status")).toHaveText(`Added "${added}"`);
      await expect.soft(entryNamed(page, added)).toHaveText(added);
      await expect.soft(page.getByTestId("item")).toHaveCount(before + 1);
      expect.soft(page.url()).toBe(url);
    });

    await test.step("outcome: every saved item is listed by name, the added one included", async () => {
      const count = await savedCount(request);
      for (const name of [...seeded, added]) await expect.soft(entryNamed(page, name)).toHaveText(name);
      await expect(page.getByTestId("item")).toHaveCount(count);
    });
  });
});
