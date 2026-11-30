// Page object for the Items page of e2e-frontend, and API helpers for seeding its data.
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";
export const uiUrl =
  process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";

export function uniqueName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createItem(request: APIRequestContext, name: string): Promise<string> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return (await res.json()).id;
}

/** Deletes every saved item whose name starts with one of the prefixes (paged with ?limit, which lists every item). */
export async function deleteItemsNamed(request: APIRequestContext, prefixes: string[]): Promise<void> {
  let offset = 0;
  const doomed: string[] = [];
  for (;;) {
    const res = await request.get(`${apiUrl}/api/items?limit=100&offset=${offset}`);
    const page = await res.json();
    for (const item of page) if (prefixes.some((p) => item.name.startsWith(p))) doomed.push(item.id);
    if (page.length < 100) break;
    offset += 100;
  }
  for (const id of doomed) await request.delete(`${apiUrl}/api/items/${id}`);
}

export class ItemsPage {
  readonly list: Locator;
  readonly entries: Locator;
  readonly countValue: Locator;
  readonly status: Locator;
  readonly emptyState: Locator;
  readonly nameInput: Locator;
  readonly addButton: Locator;

  constructor(readonly page: Page) {
    this.list = page.getByTestId("item-list");
    this.entries = this.list.getByTestId("item");
    this.countValue = page.getByTestId("item-count-value");
    this.status = page.getByTestId("status");
    this.emptyState = page.getByTestId("empty-state");
    this.nameInput = page.getByTestId("item-name-input");
    this.addButton = page.getByTestId("add-item-submit");
  }

  entry(name: string): Locator {
    return this.entries.filter({ hasText: new RegExp(`^${name}$`) });
  }

  async open(): Promise<void> {
    await this.page.goto(`${uiUrl}/`);
    await this.waitLoaded();
  }

  /** Waits until the list and the Total items count have loaded. */
  async waitLoaded(): Promise<void> {
    await expect(this.status).toHaveText("");
    await expect(this.countValue).toHaveText(/^\d+$/);
  }

  async shownTotal(): Promise<number> {
    return Number(await this.countValue.textContent());
  }
}
