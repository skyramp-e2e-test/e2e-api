// Item labels on the e2e-frontend items page are shown trimmed.
// The API trims names it stores, so the untrimmed list responses these cases need are stubbed in the browser.
import { test, expect, Page } from "@playwright/test";
import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const FRONTEND_URL = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";

async function stubList(page: Page, items: unknown[]) {
  await page.route("**/api/items/count", (route) => route.fulfill({ json: { count: items.length } }));
  await page.route("**/api/items", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return route.fulfill({ json: items });
  });
}

test("string items are shown without surrounding whitespace", async ({ page: rawPage }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  await stubList(rawPage, ["  Widget  ", "\tGadget\n"]);
  await page.goto(FRONTEND_URL + "/");
  const items = page.getByTestId("item");
  await expect(items).toHaveCount(2);
  await expect(page.locator('[data-testid="item"][data-index="0"]')).toHaveText("Widget", { useInnerText: false });
  // textContent compared exactly, so whitespace is not normalised away.
  await expect.poll(() => items.evaluateAll((els) => els.map((e) => e.textContent))).toEqual(["Widget", "Gadget"]);
});

test("object items show their name or title without surrounding whitespace", async ({ page: rawPage }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  await stubList(rawPage, [{ id: "1", name: "  Widget  " }, { id: "2", title: "  Gadget " }]);
  await page.goto(FRONTEND_URL + "/");
  await expect(page.getByTestId("item")).toHaveCount(2);
  const first = page.locator('[data-testid="item"][data-item-id="1"]');
  const second = page.locator('[data-testid="item"][data-item-id="2"]');
  await expect.poll(() => first.evaluate((e) => e.textContent)).toBe("Widget");
  await expect.poll(() => second.evaluate((e) => e.textContent)).toBe("Gadget");
});

test("an added item appears trimmed in the reloaded list with the Added status", async ({ page: rawPage }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  let list: unknown[] = ["  Widget  "];
  let postBody: unknown;
  await rawPage.route("**/api/items/count", (route) => route.fulfill({ json: { count: list.length } }));
  await rawPage.route("**/api/items", (route) => {
    if (route.request().method() === "POST") {
      postBody = route.request().postDataJSON();
      list = ["  Widget  ", "  New one  "];
      return route.fulfill({ status: 201, json: { id: "n", name: "New one" } });
    }
    return route.fulfill({ json: list });
  });
  await page.goto(FRONTEND_URL + "/");
  const items = page.getByTestId("item");
  await expect(items).toHaveCount(1);
  await page.getByTestId("item-name-input").fill("New one");
  await page.getByTestId("add-item-submit").click();
  await expect(page.getByTestId("status")).toHaveText('Added "New one"');
  expect(postBody).toEqual({ name: "New one" });
  await expect.poll(() => items.evaluateAll((els) => els.map((e) => e.textContent))).toEqual(["Widget", "New one"]);
});

test("number and boolean items are shown as their String value", async ({ page: rawPage }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  await stubList(rawPage, [42, true]);
  await page.goto(FRONTEND_URL + "/");
  const items = page.getByTestId("item");
  await expect(items).toHaveCount(2);
  await expect.poll(() => items.evaluateAll((els) => els.map((e) => e.textContent))).toEqual(["42", "true"]);
  await expect(page.getByTestId("status")).toHaveAttribute("data-state", "ok");
});
