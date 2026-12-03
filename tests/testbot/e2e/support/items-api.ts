import type { APIRequestContext } from '@playwright/test';

export const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || 'http://localhost:3000').replace(/\/+$/, '');

/** A unique item name of the given length, so a test finds (and removes) only what it made. */
export function uniqueName(length: number): string {
  return `T${Date.now()}${Math.random().toString(36).slice(2, 8)}`.padEnd(length, 'x').slice(0, length);
}

/** Deletes, through the API, every item with exactly this name. */
export async function deleteItemsNamed(request: APIRequestContext, name: string): Promise<void> {
  const res = await request.get(`${apiUrl}/api/items`);
  const items: Array<{ id: string; name: string }> = await res.json();
  for (const item of items.filter((i) => i.name === name)) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}
