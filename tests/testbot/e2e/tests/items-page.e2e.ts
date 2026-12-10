// Items page (e2e-frontend /): EWA-6 AC2 and AC3.
// Drafted from a Skyramp walk of the add-item form, then extended.
import { randomUUID } from "crypto";
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext, Page } from "@playwright/test";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must give the address of the app under test`);
  return value.replace(/\/$/, "");
}

const uiUrl = requireEnv("SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND");
const apiUrl = requireEnv("SKYRAMP_TEST_SERVICE_URL_E2E_API");

// Every name starts with this prefix, so .skyramp/cleanup can find leftovers.
const PREFIX = "tb-items-page-";
const uniqueName = (label: string) => `${PREFIX}${label}-${randomUUID()}`;

let createdIds: string[] = [];

async function createItem(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  createdIds.push(body.id);
  return body;
}

async function savedCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl}/api/items/count`);
  expect(res.status()).toBe(200);
  return (await res.json()).count;
}

async function openItemsPage(page: Page) {
  await page.goto(`${uiUrl}/`);
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", /^\d+$/);
  await expect(page.getByTestId("status")).toHaveText("");
  await expect(page.getByTestId("item-count-value")).toHaveText(/^\d+$/);
}

const entries = (page: Page) => page.getByTestId("item-list").getByTestId("item");

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(15000);
  createdIds = [];
});

test.afterEach(async ({ request }) => {
  for (const id of createdIds) await request.delete(`${apiUrl}/api/items/${id}`);
});

test("shows one entry per saved item, each with its name", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("several-1"), uniqueName("several-2"), uniqueName("several-3")];
  for (const name of names) await createItem(request, name);
  const total = await savedCount(request);

  await openItemsPage(page);
  for (const name of names) {
    await expect.soft(entries(page).filter({ hasText: name })).toHaveText([name]);
  }
  await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(total));
  await expect(entries(page)).toHaveCount(total);
});

test("shows the newest saved item, last in the list", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const newest = await createItem(request, uniqueName("newest"));

  await openItemsPage(page);
  const entry = page.locator(`[data-testid="item"][data-item-id="${newest.id}"]`);
  await expect(entry).toHaveText(newest.name);
});

test("Total items equals the number of entries listed", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await createItem(request, uniqueName("total"));

  await openItemsPage(page);
  const total = Number(await page.getByTestId("item-count-value").textContent());
  await expect(entries(page)).toHaveCount(total);
});

async function addThroughForm(page: Page, name: string) {
  const urlBefore = page.url();
  let loads = 0;
  page.on("load", () => { loads += 1; });
  await page.getByTestId("item-name-input").fill(name);
  const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByTestId("add-item-submit").click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  createdIds.push((await response.json()).id);
  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  expect(page.url()).toBe(urlBefore);
  expect(loads).toBe(0);
}

test("an item added through the form appears in the list without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  await openItemsPage(page);
  const before = await entries(page).count();
  const name = uniqueName("form");

  await addThroughForm(page, name);
  await expect.soft(entries(page).filter({ hasText: name })).toHaveText([name]);
  await expect(entries(page)).toHaveCount(before + 1);
});

test("items listed before an add stay listed after it", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  await createItem(request, uniqueName("kept-1"));
  await createItem(request, uniqueName("kept-2"));
  await openItemsPage(page);
  const namesBefore = await entries(page).allTextContents();
  expect(namesBefore.length).toBeGreaterThan(0);

  await addThroughForm(page, uniqueName("form-kept"));
  await expect.poll(() => entries(page).allTextContents()).toEqual(expect.arrayContaining(namesBefore));
});

test("journey: see every saved item on the Items page", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("j1-1"), uniqueName("j1-2"), uniqueName("j1-3")];
  const created: { id: string; name: string }[] = [];
  for (const name of names) created.push(await createItem(request, name));
  const newest = created[created.length - 1];

  await test.step("1. open the Items page and see one entry per saved item, the newest included", async () => {
    await openItemsPage(page);
    for (const name of names) {
      await expect.soft(entries(page).filter({ hasText: name })).toHaveText([name]);
    }
    await expect.soft(page.locator(`[data-testid="item"][data-item-id="${newest.id}"]`)).toHaveText(newest.name);
  });

  await test.step("2. compare the list with the Total items figure", async () => {
    const total = await savedCount(request);
    await expect.soft(page.getByTestId("item-count-value")).toHaveText(String(total));
    await expect(entries(page)).toHaveCount(total);
  });
});

test("journey: add an item and see it appear without reloading", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("j2");
  let namesBefore: string[] = [];
  let before = 0;

  await test.step("1. open the Items page and wait for the list", async () => {
    await openItemsPage(page);
    namesBefore = await entries(page).allTextContents();
    before = namesBefore.length;
    await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", String(before));
  });

  await test.step("2. type a new item name and click Add", async () => {
    await addThroughForm(page, name);
    await expect.soft.poll(() => entries(page).allTextContents()).toEqual(expect.arrayContaining(namesBefore));
    await expect.soft(entries(page).filter({ hasText: name })).toHaveText([name]);
    await expect(entries(page)).toHaveCount(before + 1);
  });
});
