// Items page (e2e-frontend) and the running items API, EWA-6 AC1-AC3.
// Tests in this file run one after another: the last one empties the store.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import {
  apiUrl,
  createItemThroughFrontend,
  deleteAllItems,
  deleteItemsNamed,
  itemCount,
  uiUrl,
  uniqueName,
} from "../support/items-api";

test.describe.configure({ mode: "default", timeout: 60000 });

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

async function openItemsPage(page: Page): Promise<Page> {
  const p = newSkyrampPlaywrightPage(page) as Page;
  p.setDefaultTimeout(15000);
  await p.goto(`${uiUrl()}/`);
  await expect(p.getByTestId("status")).toHaveText("");
  return p;
}

async function addThroughForm(p: Page, name: string) {
  await p.getByTestId("item-name-input").fill(name);
  const posted = p.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await p.getByTestId("add-item-submit").click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);
  await expect(p.getByTestId("status")).toHaveText(`Added "${name}"`);
}

const entries = (p: Page) => p.getByTestId("item");

test("running API lists a newly created item and as many items as it counts", async ({ request }) => {
  const name = uniqueName("live");
  created.push(name);
  const before = await itemCount(request);
  const post = await request.post(`${apiUrl()}/api/items`, { data: { name } });
  expect(post.status()).toBe(201);
  const { id } = await post.json();

  const list = await request.get(`${apiUrl()}/api/items`);
  expect(list.status()).toBe(200);
  const body: { id: string; name: string }[] = await list.json();
  expect.soft(body).toContainEqual(expect.objectContaining({ id, name }));
  expect(await itemCount(request)).toBe(before + 1);
  expect(body).toHaveLength(before + 1);
});

test("Items page lists one entry per saved item, each showing its name", async ({ page, request }) => {
  const names = ["A", "B", "C"].map((l) => uniqueName(`list-${l}`));
  created.push(...names);
  for (const name of names) await createItemThroughFrontend(request, name);

  const p = await openItemsPage(page);
  for (const name of names) {
    await expect.soft(entries(p).filter({ hasText: name })).toHaveCount(1);
  }
  await expect(entries(p)).toHaveCount(await itemCount(request));
});

test("Items page total agrees with the number of list entries", async ({ page, request }) => {
  const names = ["A", "B"].map((l) => uniqueName(`total-${l}`));
  created.push(...names);
  for (const name of names) await createItemThroughFrontend(request, name);

  const p = await openItemsPage(page);
  const total = await itemCount(request);
  await expect(p.getByTestId("item-count-value")).toHaveText(String(total));
  await expect(entries(p)).toHaveCount(total);
});

test("an item added through the form appears in the list without a reload", async ({ page }) => {
  const name = uniqueName("form");
  created.push(name);
  const p = await openItemsPage(page);
  await addThroughForm(p, name);
  await expect(entries(p).filter({ hasText: name })).toHaveText([name]);
});

test("adding an item through the form grows the list by exactly one entry", async ({ page, request }) => {
  const seed = uniqueName("grow-seed");
  created.push(seed);
  await createItemThroughFrontend(request, seed);
  const p = await openItemsPage(page);
  const before = await itemCount(request);

  const name = uniqueName("grow");
  created.push(name);
  await addThroughForm(p, name);
  await expect(p.getByTestId("item-count-value")).toHaveText(String(before + 1));
  await expect(entries(p)).toHaveCount(before + 1);
});

test("user sees every saved item on the Items page and adds a new one", async ({ page, request }) => {
  const seeded = ["A", "B", "C"].map((l) => uniqueName(`journey-${l}`));
  const added = uniqueName("journey-new");
  created.push(...seeded, added);
  for (const name of seeded) await createItemThroughFrontend(request, name);
  let p = page;

  await test.step("1. open the Items page with items already saved", async () => {
    p = await openItemsPage(page);
    for (const name of seeded) {
      await expect.soft(entries(p).filter({ hasText: name })).toHaveCount(1);
    }
    const total = await itemCount(request);
    await expect.soft(p.getByTestId("item-count-value")).toHaveText(String(total));
    await expect.soft(entries(p)).toHaveCount(total);
  });

  await test.step("2. type a new item name and click Add", async () => {
    const before = await itemCount(request);
    await addThroughForm(p, added);
    await expect.soft(entries(p).filter({ hasText: added })).toHaveText([added]);
    await expect.soft(p.getByTestId("item-count-value")).toHaveText(String(before + 1));
    await expect.soft(entries(p)).toHaveCount(before + 1);
  });

  for (const name of [...seeded, added]) {
    await expect.soft(entries(p).filter({ hasText: name })).toHaveCount(1);
  }
  await expect(entries(p)).toHaveCount(await itemCount(request));
});

test("Items page shows the only saved item instead of the empty state", async ({ page, request }) => {
  await deleteAllItems(request);
  expect(await itemCount(request)).toBe(0);
  const name = uniqueName("single");
  created.push(name);
  await createItemThroughFrontend(request, name);

  const p = await openItemsPage(page);
  await expect(p.getByTestId("item-count-value")).toHaveText("1");
  await expect(entries(p)).toHaveText([name]);
  await expect(p.getByTestId("empty-state")).toBeHidden();
});
