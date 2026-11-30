import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";

export const frontendUrl = (
  process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || process.env.SKYRAMP_TEST_SERVICE_URL_UI || "http://localhost:8080"
).replace(/\/+$/, "");
export const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000").replace(/\/+$/, "");

/** Every item test data starts with this, so a leftover cleanup can find it. */
export const NAME_PREFIX = "Testbot item";
export const uniqueName = (label: string) =>
  `${NAME_PREFIX} ${label} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function seedItem(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return res.json();
}

/** Deletes every item with one of these names, through the API (?q finds it even when the full list drops it). */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]) {
  for (const name of names) {
    const res = await request.get(`${apiUrl}/api/items`, { params: { q: name, limit: "100" } });
    if (!res.ok()) continue;
    for (const item of (await res.json()) as { id: string; name: string }[]) {
      if (item.name === name) await request.delete(`${apiUrl}/api/items/${item.id}`);
    }
  }
}

export class ItemsPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = newSkyrampPlaywrightPage(page) as Page;
  }

  get list() { return this.page.getByTestId("item-list"); }
  get entries() { return this.list.getByTestId("item"); }
  entryNamed(name: string) { return this.entries.filter({ hasText: name }); }
  get countBox() { return this.page.getByTestId("item-count"); }
  get countValue() { return this.page.getByTestId("item-count-value"); }
  get nameInput() { return this.page.getByTestId("item-name-input"); }
  get addButton() { return this.page.getByTestId("add-item-submit"); }
  get status() { return this.page.getByTestId("status"); }

  async open() {
    await this.page.goto(`${frontendUrl}/`);
    await expect(this.list).toHaveAttribute("data-count", /\d+/);
    await expect(this.status).toHaveText("");
    await expect(this.countBox).toHaveAttribute("data-state", "ok");
  }
}
