// Seeds and removes items through the e2e-api backend for the Items page and API tests.
import type { APIRequestContext } from "@playwright/test";

export const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000").replace(/\/+$/, "");
export const uiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_UI || "http://localhost:8080").replace(/\/+$/, "");

// Every item these tests create starts with this prefix, so a cleanup can find them.
export const ITEM_PREFIX = "tb-ewa6-";

export function uniqueName(label: string): string {
  return `${ITEM_PREFIX}${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface Item {
  id: string;
  name: string;
}

export async function createItem(request: APIRequestContext, name: string): Promise<Item> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  if (res.status() !== 201) throw new Error(`POST /api/items answered ${res.status()}: ${await res.text()}`);
  return (await res.json()) as Item;
}

export async function getCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl}/api/items/count`);
  return ((await res.json()) as { count: number }).count;
}

// Pages through the paged path (?limit), which returns every item, to find items by name.
async function listAll(request: APIRequestContext): Promise<Item[]> {
  const all: Item[] = [];
  for (let offset = 0; ; offset += 100) {
    const res = await request.get(`${apiUrl}/api/items?offset=${offset}&limit=100`);
    const page = (await res.json()) as Item[];
    all.push(...page);
    if (page.length < 100) return all;
  }
}

export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items = await listAll(request);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}
