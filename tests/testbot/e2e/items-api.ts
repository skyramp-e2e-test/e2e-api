// Shared by the Items page browser tests: addresses, and seeding / removing items through the API.
import type { APIRequestContext } from "@playwright/test";

export const apiUrl = process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000";
export const pageUrl =
  process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND || "http://localhost:8080";

export interface Item {
  id: string | number;
  name: string;
}

/** A name unique to this run, so the test finds its own items among others. */
export function uniqueName(label: string): string {
  return `ewa6-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createItem(request: APIRequestContext, name: string): Promise<Item> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  if (res.status() !== 201) throw new Error(`seeding ${name}: ${res.status()} ${await res.text()}`);
  return (await res.json()) as Item;
}

/** Deletes every item whose name is in names, paging with ?limit so no item is missed. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const wanted = new Set(names);
  const ids: Array<string | number> = [];
  for (let offset = 0; ; offset += 100) {
    const res = await request.get(`${apiUrl}/api/items?limit=100&offset=${offset}`);
    const page = (await res.json()) as Item[];
    for (const item of page) if (wanted.has(item.name)) ids.push(item.id);
    if (page.length < 100) break;
  }
  for (const id of ids) await request.delete(`${apiUrl}/api/items/${id}`);
}
