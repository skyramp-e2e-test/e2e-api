// Adding an item through the e2e-frontend form, against the real API, lists it without surrounding whitespace.
import { test, expect, getBaseUrl, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const pageTimeout = 15000;
const frontendUrl = getBaseUrl("SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND", "http://localhost:8080");
const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

test("adding an item with spaces around its name lists it trimmed", async ({ page: rawPage, request }) => {
  rawPage.setDefaultTimeout(pageTimeout);
  const page = newSkyrampPlaywrightPage(rawPage);
  const name = `Trim Journey ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const list = page.getByTestId("item-list");
  const status = page.getByTestId("status");
  let countBefore = -1;

  try {
    await test.step("open the items page", async () => {
      await page.goto(`${frontendUrl}/`);
      await expect(status).toHaveText("");
      await expect(page.getByTestId("item-count")).toHaveAttribute("data-state", "ok");
      countBefore = Number(await page.getByTestId("item-count").getAttribute("data-count"));
    });

    await test.step("type a name with surrounding spaces and click Add", async () => {
      await page.getByTestId("item-name-input").fill(`  ${name}  `);
      const postRequest = rawPage.waitForRequest(
        (req) => req.method() === "POST" && new URL(req.url()).pathname === "/api/items",
      );
      await page.getByTestId("add-item-submit").click();
      expect.soft((await postRequest).postDataJSON()).toEqual({ name });
      await expect.soft(status).toHaveAttribute("data-state", "ok");
      await expect.soft(status).toHaveText(`Added "${name}"`);
    });

    await test.step("see the new item in the reloaded list", async () => {
      await expect.soft(list.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
      expect.soft(await list.getByTestId("item").filter({ hasText: name }).textContent()).toBe(name);
      await page.reload();
      await expect(list.getByTestId("item").filter({ hasText: name })).toHaveCount(1);
      expect(await list.getByTestId("item").filter({ hasText: name }).textContent()).toBe(name);
      await expect(page.getByTestId("item-count")).toHaveAttribute("data-count", String(countBefore + 1));
    });
  } finally {
    const res = await request.get(`${apiUrl}/api/items`);
    const body = await res.json();
    const items = Array.isArray(body) ? body : (body.items ?? []);
    for (const it of items) {
      if (it.name === name) await request.delete(`${apiUrl}/api/items/${it.id}`);
    }
  }
});
