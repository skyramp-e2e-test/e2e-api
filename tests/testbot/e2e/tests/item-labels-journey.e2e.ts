// Journey: view the items list and add an item, seeing labels without stray spaces.
// Runs against the real frontend and API, with no stubbed responses.
import { test, expect } from "@playwright/test";
import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const FRONTEND_URL = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";
const API_URL = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

test("view the items list and add an item, seeing labels without stray spaces", async ({ page: rawPage, request }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  const newName = `New one ${Date.now()}`;
  const items = page.getByTestId("item");
  const labels = () => items.evaluateAll((els) => els.map((e) => e.textContent ?? ""));
  let createdId: string | undefined;

  try {
    await test.step("1. open the items page and see labels without stray spaces", async () => {
      await page.goto(FRONTEND_URL + "/");
      await expect(page.getByTestId("status")).toHaveAttribute("data-state", "ok");
      const shown = await labels();
      expect.soft(shown).toEqual(shown.map((l) => l.trim()));
    });

    await test.step("2. add an item and see it trimmed with the Added status", async () => {
      await page.getByTestId("item-name-input").fill(`  ${newName}  `);
      const created = rawPage.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/api/items"));
      await page.getByTestId("add-item-submit").click();
      const response = await created;
      expect(response.request().postDataJSON()).toEqual({ name: newName });
      expect(response.status()).toBe(201);
      createdId = (await response.json()).id;
      await expect(page.getByTestId("status")).toHaveText(`Added "${newName}"`);
      await expect(items.filter({ hasText: newName })).toHaveCount(1);
      await expect.poll(async () => (await labels()).filter((l) => l.includes(newName))).toEqual([newName]);
      await page.reload();
      await expect.poll(async () => (await labels()).filter((l) => l.includes(newName))).toEqual([newName]);
    });
  } finally {
    if (createdId) await request.delete(`${API_URL}/api/items/${createdId}`);
  }
});
