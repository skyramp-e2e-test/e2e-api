// Shared setup for the Items page tests: service addresses and item seeding/cleanup through the API.
import type { APIRequestContext } from "@playwright/test";

export function serviceUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must name the service address these tests run against`);
  return value.replace(/\/$/, "");
}

export const uiUrl = () => serviceUrl("SKYRAMP_TEST_SERVICE_URL_UI");
export const apiUrl = () => serviceUrl("SKYRAMP_TEST_SERVICE_URL_E2E_API");

// Every item these tests create starts with this, so the cleanup script can find what a stopped run left.
export const uniqueName = (label: string) =>
  `tb-items-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export type Item = { id: string; name: string };

export async function createItemThroughFrontend(request: APIRequestContext, name: string): Promise<Item> {
  const res = await request.post(`${uiUrl()}/api/items`, { data: { name } });
  if (res.status() !== 201) throw new Error(`seeding ${name} failed: ${res.status()} ${await res.text()}`);
  return res.json();
}

// Reads every item with ?limit (pages of 100), the path the change leaves as it was.
export async function listAllItems(request: APIRequestContext): Promise<Item[]> {
  const all: Item[] = [];
  for (let offset = 0; ; offset += 100) {
    const res = await request.get(`${apiUrl()}/api/items?limit=100&offset=${offset}`);
    const page: Item[] = await res.json();
    all.push(...page);
    if (page.length < 100) return all;
  }
}

export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items = await listAllItems(request);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl()}/api/items/${item.id}`);
  }
}

export async function deleteAllItems(request: APIRequestContext): Promise<void> {
  for (const item of await listAllItems(request)) {
    await request.delete(`${apiUrl()}/api/items/${item.id}`);
  }
}

export async function itemCount(request: APIRequestContext): Promise<number> {
  const res = await request.get(`${apiUrl()}/api/items/count`);
  return (await res.json()).count;
}
