// EWA-6 AC2 and AC3: the Items page lists every saved item and shows a new one without a reload.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { createItem, deleteItemsNamed, pageUrl, uniqueName } from "../support/items-api";

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

test("Items page lists every saved item, last one included, and the count matches the list", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("Page item one"), uniqueName("Page item two"), uniqueName("Page item three")];
  for (const name of names) {
    created.push(name);
    await createItem(request, name);
  }

  await page.goto(`${pageUrl}/`);
  await expect(page.getByTestId("status")).toHaveText("");
  const list = page.getByTestId("item-list");
  for (const name of names) {
    await expect.soft(list.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
  }
  const entries = await list.getByTestId("item").count();
  await expect(page.getByTestId("item-count-value")).toHaveText(String(entries));
  await expect(list).toHaveAttribute("data-count", String(entries));
});

test("a name added with the New item form is listed without a reload and the count grows by one", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Form item");
  created.push(name);

  await page.goto(`${pageUrl}/`);
  await expect(page.getByTestId("status")).toHaveText("");
  const before = await page.getByTestId("item").count();
  let navigations = 0;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) navigations += 1;
  });

  await page.getByTestId("item-name-input").fill(name);
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByTestId("add-item-submit").click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name });
  expect(response.status()).toBe(201);

  await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
  await expect(page.getByTestId("status")).toHaveAttribute("data-state", "ok");
  await expect.soft(page.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
  await expect.soft(page.getByTestId("item")).toHaveCount(before + 1);
  await expect(page.getByTestId("item-count-value")).toHaveText(String(before + 1));
  expect(page.url()).toBe(`${pageUrl}/`);
  expect(navigations).toBe(0);
});

test("journey: see every saved item on the Items page", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const names = [uniqueName("Journey item one"), uniqueName("Journey item two")];
  for (const name of names) {
    created.push(name);
    await createItem(request, name);
  }

  await test.step("1. open the Items page after items were saved", async () => {
    await page.goto(`${pageUrl}/`);
    await expect(page.getByTestId("page-title")).toHaveText("Items");
    await expect(page.getByTestId("status")).toHaveText("");
  });

  await test.step("2. one entry per saved item, last one included, count equals entries", async () => {
    const list = page.getByTestId("item-list");
    for (const name of names) {
      await expect.soft(list.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
    }
    const entries = await list.getByTestId("item").count();
    await expect(page.getByTestId("item-count-value")).toHaveText(String(entries));
  });
});

test("journey: add an item with the New item form and see it appear", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Journey form item");
  created.push(name);
  let before = 0;
  let navigations = 0;

  await test.step("1. open the Items page and note the list", async () => {
    await page.goto(`${pageUrl}/`);
    await expect(page.getByTestId("status")).toHaveText("");
    before = await page.getByTestId("item").count();
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) navigations += 1;
    });
  });

  await test.step("2. type a name, click Add, see it listed without a reload", async () => {
    await page.getByTestId("item-name-input").fill(name);
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await page.getByTestId("add-item-submit").click();
    checkRequestPayload((await posted).request().postDataJSON(), { name });
    await expect(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    await expect.soft(page.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
    await expect.soft(page.getByTestId("item")).toHaveCount(before + 1);
    await expect(page.getByTestId("item-count-value")).toHaveText(String(before + 1));
    expect(navigations).toBe(0);
  });
});
