// Items page (e2e-frontend) against the real e2e-api: EWA-6 AC2 and AC3.
import type { APIRequestContext, Page } from "@playwright/test";
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const uiUrl =
  process.env.SKYRAMP_TEST_SERVICE_URL_UI ||
  process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND ||
  "http://localhost:8080";
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

// Every item these tests create starts with this prefix, so their cleanup finds it.
const PREFIX = "Testbot e2e";
const unique = (label: string) =>
  `${PREFIX} ${label} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

type Item = { id: string; name: string };

async function listAll(request: APIRequestContext): Promise<Item[]> {
  // ?limit=100 is answered in full, so it is not affected by how the unlimited list is built.
  const res = await request.get(`${apiUrl}/api/items?limit=100`);
  expect(res.status()).toBe(200);
  return res.json();
}

async function createItem(request: APIRequestContext, name: string): Promise<Item> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return res.json();
}

async function deleteOurs(request: APIRequestContext) {
  for (const item of await listAll(request)) {
    if (item.name.startsWith(PREFIX)) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

class ItemsPage {
  constructor(readonly page: Page) {}
  list = () => this.page.getByTestId("item-list");
  entries = () => this.list().getByTestId("item");
  entry = (name: string) => this.entries().filter({ has: this.page.getByText(name, { exact: true }) });
  count = () => this.page.getByTestId("item-count");
  status = () => this.page.getByTestId("status");
  emptyState = () => this.page.getByTestId("empty-state");
  nameInput = () => this.page.getByTestId("item-name-input");
  submit = () => this.page.getByTestId("add-item-submit");

  async open() {
    await this.page.goto(`${uiUrl}/`);
    await expect(this.list()).toHaveAttribute("data-count", /\d+/);
    await expect(this.count()).toHaveAttribute("data-state", "ok");
  }

  async add(name: string) {
    await this.nameInput().fill(name);
    const posted = this.page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await this.submit().click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name });
    expect(response.status()).toBe(201);
  }
}

test.afterEach(async ({ request }) => {
  await deleteOurs(request);
});

test("Items page lists every saved item by name", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [unique("one"), unique("two"), unique("three")];
  for (const name of names) await createItem(request, name);
  const total = (await listAll(request)).length;

  const items = new ItemsPage(page);
  await items.open();
  for (const name of names) {
    await expect.soft(items.entry(name), `entry for ${name}`).toHaveCount(1);
  }
  await expect(items.list()).toHaveAttribute("data-count", String(total));
});

test("Total items above the list equals the number of entries listed", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  for (const label of ["a", "b", "c"]) await createItem(request, unique(label));
  const total = (await listAll(request)).length;

  const items = new ItemsPage(page);
  await items.open();
  await expect(items.count()).toHaveAttribute("data-count", String(total));
  await expect(items.entries()).toHaveCount(total);
});

test("An item added with the form appears in the list without a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await createItem(request, unique("existing"));
  const items = new ItemsPage(page);
  await items.open();
  const before = await items.entries().count();
  let navigations = 0;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) navigations += 1;
  });

  const name = unique("added");
  await items.add(name);

  await expect(items.status()).toHaveAttribute("data-state", "ok");
  await expect(items.status()).toHaveText(`Added "${name}"`);
  await expect.soft(items.entry(name)).toHaveCount(1);
  await expect.soft(items.entries()).toHaveCount(before + 1);
  await expect(items.list()).toHaveAttribute("data-count", String(before + 1));
  expect(navigations).toBe(0);
});

test("Adding the first item to an empty list shows it and hides the empty state", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  for (const item of await listAll(request)) {
    expect((await request.delete(`${apiUrl}/api/items/${item.id}`)).status()).toBe(204);
  }
  const items = new ItemsPage(page);
  await items.open();
  await expect(items.emptyState()).toBeVisible();
  await expect(items.emptyState()).toHaveText("No items yet.");

  const name = unique("First item");
  await items.add(name);

  await expect(items.status()).toHaveText(`Added "${name}"`);
  await expect.soft(items.entries()).toHaveCount(1);
  await expect.soft(items.entry(name)).toHaveCount(1);
  await expect(items.emptyState()).toBeHidden();
});

test("Journey: open the Items page and see every item", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [unique("j1 one"), unique("j1 two"), unique("j1 three")];
  for (const name of names) await createItem(request, name);
  const total = (await listAll(request)).length;
  const items = new ItemsPage(page);

  await test.step("1. open the Items page and see one entry per saved item", async () => {
    await items.open();
    for (const name of names) {
      await expect.soft(items.entry(name), `entry for ${name}`).toHaveCount(1);
    }
    await expect.soft(items.entries()).toHaveCount(total);
  });

  await test.step("2. Total items equals the number of entries listed", async () => {
    await expect.soft(items.count()).toHaveAttribute("data-count", String(total));
    await expect(items.count()).toHaveAttribute("data-count", String(await items.entries().count()));
  });
});

test("Journey: add an item with the form and see it listed", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await createItem(request, unique("j2 existing"));
  const items = new ItemsPage(page);
  const name = unique("j2 added");
  let before = 0;
  let navigations = 0;

  await test.step("1. type a new item name into the Item name field", async () => {
    await items.open();
    before = await items.entries().count();
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) navigations += 1;
    });
    await items.nameInput().fill(name);
    await expect.soft(items.nameInput()).toHaveValue(name);
    await expect.soft(items.entry(name)).toHaveCount(0);
  });

  await test.step("2. click Add and see the new item listed without a reload", async () => {
    const posted = page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await items.submit().click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name });
    await expect(items.status()).toHaveText(`Added "${name}"`);
    await expect.soft(items.entry(name)).toHaveCount(1);
    await expect.soft(items.entries()).toHaveCount(before + 1);
    await expect.soft(items.emptyState()).toBeHidden();
    expect(navigations).toBe(0);
  });
});
