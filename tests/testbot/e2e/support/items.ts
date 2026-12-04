// Item helpers the item e2e tests share: API cleanup and adding an item through the form.
import { expect, getBaseUrl } from '@skyramp/skyramp';
import type { APIRequestContext, Page } from '@playwright/test';

export const apiUrl = getBaseUrl('SKYRAMP_TEST_SERVICE_URL_E2E_API', 'http://localhost:3000');

export async function deleteItemsNamed(request: APIRequestContext, name: string) {
  const res = await request.get(`${apiUrl}/api/items`);
  const items = (await res.json()) as Array<{ id: string; name: string }>;
  for (const item of items.filter((i) => i.name === name)) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

/** Adds `typed` through the form and checks the POST sends the trimmed name; returns the created item's id. */
export async function addThroughForm(page: Page, typed: string, name: string): Promise<string> {
  await page.getByTestId('item-name-input').fill(typed);
  const posted = page.waitForResponse(
    (r) => r.url().endsWith('/api/items') && r.request().method() === 'POST',
  );
  await page.getByTestId('add-item-submit').click();
  const res = await posted;
  expect(res.request().postDataJSON()).toEqual({ name });
  expect(res.status()).toBe(201);
  const created = (await res.json()) as { id: string; name: string };
  expect(created.name).toBe(name);
  return String(created.id);
}
