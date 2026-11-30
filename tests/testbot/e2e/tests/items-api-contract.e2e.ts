// GET /api/items against the running e2e-api: the list agrees with /api/items/count (EWA-6 AC1).
import { test, expect } from "@playwright/test";
import { apiUrl, createItem, deleteItemsNamed, getCount, uniqueName } from "../support/items-api";

test("lists a newly created item and as many items as the count", async ({ request }) => {
  const name = uniqueName("contract");
  try {
    const created = await createItem(request, name);
    const res = await request.get(`${apiUrl}/api/items`);
    expect(res.status()).toBe(200);
    const items = (await res.json()) as { id: string; name: string }[];
    const count = await getCount(request);
    expect.soft(items.filter((i) => i.id === created.id).map((i) => i.name)).toEqual([name]);
    expect(items).toHaveLength(count);
  } finally {
    await deleteItemsNamed(request, [name]);
  }
});
