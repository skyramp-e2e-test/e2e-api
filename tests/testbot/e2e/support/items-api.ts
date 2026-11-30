// Seeds and removes items through the e2e-api HTTP API for the Items page tests.
import type { APIRequestContext } from "@playwright/test";

export const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000").replace(/\/+$/, "");
export const pageUrl = (
  process.env.SKYRAMP_TEST_SERVICE_URL_UI ||
  process.env.SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND ||
  "http://localhost:8080"
).replace(/\/+$/, "");

export const uniqueName = (label: string) => `${label} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function createItem(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const res = await request.post(`${apiUrl}/api/items`, { data: { name } });
  if (res.status() !== 201) throw new Error(`seeding ${name} answered ${res.status()}`);
  return res.json();
}

// ?limit=100 so the list is read in full (without a limit the API leaves the last item out).
export async function listAllItems(request: APIRequestContext): Promise<{ id: string; name: string }[]> {
  const res = await request.get(`${apiUrl}/api/items?limit=100`);
  return res.json();
}

export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listAllItems(request)) {
    if (names.includes(item.name)) await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

export async function deleteAllItems(request: APIRequestContext): Promise<void> {
  for (const item of await listAllItems(request)) await request.delete(`${apiUrl}/api/items/${item.id}`);
}
