import { test, expect } from "@playwright/test";
import { apiUrl, createItem, deleteItemsNamed, uniqueName } from "./items-data";

test.describe("GET /api/items against the running API", () => {
  const name = uniqueName("last");
  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, [name]);
  });

  // EWA-6 AC1
  test("keeps the most recently saved item and agrees with /api/items/count", async ({ request }) => {
    const created = await createItem(request, name);
    const list = await request.get(`${apiUrl}/api/items`);
    expect(list.status()).toBe(200);
    const items = await list.json();
    const { count } = await (await request.get(`${apiUrl}/api/items/count`)).json();
    expect.soft(items).toHaveLength(count);
    expect(items.filter((i: { id: string }) => i.id === created.id)).toEqual([created]);
  });
});
