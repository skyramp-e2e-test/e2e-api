// Running e2e-api, GET /api/items without ?limit, EWA-6 AC1.
import { test, expect } from "@playwright/test";
import { apiUrl, deleteItemsNamed, itemCount, uniqueName } from "../support/items-api";

test("running API lists a newly created item and as many items as it counts", async ({ request }) => {
  const name = uniqueName("live-api");
  try {
    const before = await itemCount(request);
    const post = await request.post(`${apiUrl()}/api/items`, { data: { name } });
    expect(post.status()).toBe(201);
    const { id } = await post.json();

    const list = await request.get(`${apiUrl()}/api/items`);
    expect(list.status()).toBe(200);
    const body: { id: string; name: string }[] = await list.json();
    expect.soft(body).toContainEqual(expect.objectContaining({ id, name }));
    expect(await itemCount(request)).toBe(before + 1);
    expect(body).toHaveLength(before + 1);
  } finally {
    await deleteItemsNamed(request, [name]);
  }
});
