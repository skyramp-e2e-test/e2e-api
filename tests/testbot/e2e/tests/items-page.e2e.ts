// Items page (e2e-frontend) against the real e2e-api: EWA-6 AC2 and AC3.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext, Page } from "@playwright/test";

const uiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

// Both tests compare the whole list with Total items; the config runs this file's tests one after another.

const unique = (label: string) => `${label} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function deleteByNames(request: APIRequestContext, names: string[]) {
  // ?limit=100 is the largest page the API allows; the walk of every page keeps cleanup complete.
  for (let offset = 0; ; offset += 100) {
    const res = await request.get(`${apiUrl}/api/items?offset=${offset}&limit=100`);
    const page = (await res.json()) as { id: string; name: string }[];
    for (const item of page.filter((i) => names.includes(i.name))) {
      await request.delete(`${apiUrl}/api/items/${item.id}`);
    }
    if (page.length < 100) return;
  }
}

async function expectListMatchesTotal(page: Page) {
  const total = page.getByTestId("item-count-value");
  await expect(total).toHaveText(/^\d+$/);
  const totalValue = Number(await total.textContent());
  await expect.soft(page.getByTestId("item-list").getByTestId("item")).toHaveCount(totalValue);
}

test.describe("Items page", () => {
  const created: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteByNames(request, created.splice(0));
  });

  test("lists every saved item by name, the last-created included", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const names = [unique("Seed one"), unique("Seed two"), unique("Seed three")];
    for (const name of names) {
      const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
      expect(res.status()).toBe(201);
      created.push(name);
    }

    await test.step("1. open the Items page", async () => {
      await page.goto(`${uiUrl}/`);
      await expect(page.getByTestId("page-title")).toHaveText("Items");
      await expect(page.getByTestId("item-list")).toBeVisible();
      await expect(page.getByTestId("status")).not.toHaveText(/Loading/);
    });

    await test.step("2. read the list once loading has finished", async () => {
      const list = page.getByTestId("item-list");
      for (const name of names) {
        await expect.soft(list.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
      }
      await expectListMatchesTotal(page);
    });
  });

  test("shows an item added through the form without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = unique("Added item");

    await test.step("1. open the Items page", async () => {
      await page.goto(`${uiUrl}/`);
      await expect(page.getByTestId("add-item-form")).toBeVisible();
      await expect(page.getByTestId("item-list")).toBeVisible();
      await expect(page.getByTestId("status")).not.toHaveText(/Loading/);
    });

    await test.step("2. type a unique name and click Add", async () => {
      await page.getByTestId("item-name-input").fill(name);
      const postPromise = page.waitForResponse(
        (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
      );
      await page.getByTestId("add-item-submit").click();
      const post = await postPromise;
      created.push(name);
      checkRequestPayload(post.request().postDataJSON(), { name });
      expect(post.status()).toBe(201);
      await expect.soft(page.getByTestId("status")).toHaveText(`Added "${name}"`);
    });

    await test.step("3. without reloading, look at the list", async () => {
      await expect.soft(
        page.getByTestId("item-list").getByTestId("item").filter({ hasText: name }),
      ).toHaveCount(1);
      await expectListMatchesTotal(page);
    });
  });
});
