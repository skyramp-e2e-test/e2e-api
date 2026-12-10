import type { APIRequestContext } from "@playwright/test";

/** Reads a service address from its variable; this package has no default address. */
export function serviceUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must give the address of the service under test`);
  return value.replace(/\/$/, "");
}

export const apiUrl = () => serviceUrl("SKYRAMP_TEST_SERVICE_URL_E2E_API");
export const pagesUrl = () => serviceUrl("SKYRAMP_TEST_SERVICE_URL_UI");

/** A name unique to this run, so a test finds what it made, and its cleanup (prefix EWA6-) can too. */
export const uniqueName = (label: string) => `EWA6-${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

export async function createItem(request: APIRequestContext, name: string): Promise<{ id: string; name: string }> {
  const res = await request.post(`${apiUrl()}/api/items`, { data: { name } });
  if (res.status() !== 201) throw new Error(`creating ${name} answered ${res.status()}: ${await res.text()}`);
  return res.json();
}

/** Deletes, through the API, every item whose name is one of these. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const name of names) {
    const res = await request.get(`${apiUrl()}/api/items?limit=100&q=${encodeURIComponent(name)}`);
    if (!res.ok()) continue;
    for (const item of (await res.json()) as { id: string; name: string }[]) {
      if (item.name === name) await request.delete(`${apiUrl()}/api/items/${item.id}`);
    }
  }
}
