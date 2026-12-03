import type { APIRequestContext } from "@playwright/test";

// The backend the items page proxies to; the page's own server forwards no DELETE.
export const apiUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_E2E_API || "http://localhost:3000").replace(/\/+$/, "");

export const pageUrl = (process.env.SKYRAMP_TEST_SERVICE_URL_UI || "http://localhost:8080").replace(/\/+$/, "");

/** A name of exactly `length` characters that starts with a run-unique tag, so a test finds only its own items. */
export function uniqueName(length: number, fill: string): string {
  const tag = `nl-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}-`;
  return (tag + fill.repeat(length)).slice(0, length);
}

/** Deletes every item whose name is one of `names`, through the API. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const res = await request.get(`${apiUrl}/api/items`);
  const items: { id: string; name: string }[] = await res.json();
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}
