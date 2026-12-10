import { test, expect } from "@playwright/test";
import { deleteItemsNamed, serviceUrl, uniqueName } from "../support/items-api";

// EWA-6 AC3: the requests the add-item form sends through the e2e-frontend proxy, in order.
test.describe("items through the frontend proxy", () => {
  const made: string[] = [];
  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made.splice(0));
  });

  test("an item posted through the proxy is in the list the page reads next", async ({ request }) => {
    const frontend = serviceUrl("SKYRAMP_TEST_SERVICE_URL_E2E_FRONTEND");
    const name = uniqueName("Form");
    made.push(name);

    const posted = await request.post(`${frontend}/api/items`, { data: { name } });
    expect(posted.status()).toBe(201);
    const created = await posted.json();
    expect(created.name).toBe(name);

    const listed = await request.get(`${frontend}/api/items`);
    expect(listed.status()).toBe(200);
    const items = (await listed.json()) as { id: string; name: string }[];
    expect(items.filter((i) => i.name === name)).toEqual([expect.objectContaining({ id: created.id, name })]);
  });
});
