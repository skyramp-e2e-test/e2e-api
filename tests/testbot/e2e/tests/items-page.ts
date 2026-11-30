// Page object and API helpers for the e2e-frontend Items page, shared by the items browser tests.
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export const uiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || process.env.SKYRAMP_TEST_SERVICE_URL_UI || "http://localhost:8080";
export const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";

export const uniqueName = (label: string) => `${label} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export class ItemsPage {
  readonly entries: Locator;
  readonly totalValue: Locator;
  readonly status: Locator;
  readonly nameInput: Locator;
  readonly addButton: Locator;

  constructor(readonly page: Page) {
    this.entries = page.getByTestId("item-list").getByTestId("item");
    this.totalValue = page.getByTestId("item-count-value");
    this.status = page.getByTestId("status");
    this.nameInput = page.getByTestId("item-name-input");
    this.addButton = page.getByTestId("add-item-submit");
  }

  entry(name: string): Locator {
    return this.entries.filter({ hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) });
  }

  async open() {
    await this.page.goto(`${uiUrl}/`);
    await this.waitLoaded();
  }

  async waitLoaded() {
    await expect(this.status).toHaveText("");
    await expect(this.totalValue).toHaveText(/^\d+$/);
  }
}

export async function createItem(request: APIRequestContext, name: string) {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return (await res.json()) as { id: string; name: string };
}

export async function itemCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl}/api/items/count`);
  return (await res.json()).count;
}

export async function deleteItemsNamed(request: APIRequestContext, names: string[]) {
  for (const name of names) {
    const res = await request.get(`${apiUrl}/api/items?limit=100&q=${encodeURIComponent(name)}`);
    for (const item of (await res.json()) as { id: string; name: string }[]) {
      if (item.name === name) await request.delete(`${apiUrl}/api/items/${item.id}`);
    }
  }
}
