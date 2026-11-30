import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";
export const uiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";

export const uniqueName = (prefix: string): string =>
  `tb-items-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function createItem(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  expect(res.status()).toBe(201);
  return res.json();
}

/** Deletes every item whose name is one of `names`, found through the paged list (which keeps every item). */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (let offset = 0; ; offset += 100) {
    const page = await (await request.get(`${apiUrl}/api/items?limit=100&offset=${offset}`)).json();
    for (const item of page.filter((i: { name: string }) => names.includes(i.name))) {
      await request.delete(`${apiUrl}/api/items/${item.id}`);
    }
    if (page.length < 100) return;
  }
}

/** The Items page entry showing exactly `name`. */
export const itemEntry = (page: Page, name: string) =>
  page.getByTestId("item-list").getByTestId("item").filter({ hasText: new RegExp(`^${name}$`) });
