import { randomUUID } from "node:crypto";
import type { Page, Request } from "@playwright/test";
import { expect, newSkyrampPlaywrightPage, test as base } from "@skyramp/skyramp";

// The Add form of e2e-frontend against the running e2e-api: item names may be at most 100 characters.

const TOO_LONG = "Failed to add item: name must be at most 100 characters";

function serviceUrl(variable: string): string {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set: give it the address of the running app`);
  return url.replace(/\/+$/, "");
}

const test = base.extend<{ prefix: string }>({
  page: async ({ page }, use) => {
    await use(newSkyrampPlaywrightPage(page));
  },
  // Starts every name a test sends, so the items it made can be found and deleted when it ends, failed or not.
  prefix: async ({ request }, use) => {
    const prefix = `name-length-test-${Date.now()}-${randomUUID().slice(0, 8)}-`;
    await use(prefix);
    const items = `${serviceUrl("SKYRAMP_TEST_SERVICE_URL_E2E_API")}/api/items`;
    const listed = await request.get(items);
    expect(listed.status()).toBe(200);
    for (const item of await listed.json()) {
      if (item.name.startsWith(prefix)) expect((await request.delete(`${items}/${item.id}`)).status()).toBe(204);
    }
  },
});

const nameInput = (page: Page) => page.getByTestId("item-name-input");
const addButton = (page: Page) => page.getByTestId("add-item-submit");
const status = (page: Page) => page.getByTestId("status");
const itemsStarting = (page: Page, text: string) => page.getByTestId("item").filter({ hasText: text });
const itemNamed = (page: Page, name: string) => page.getByTestId("item").filter({ hasText: new RegExp(`^${name}$`) });

// The initial load clears the status line when it ends, so a form submitted before then would lose its message.
async function waitForList(page: Page) {
  await expect(page.getByTestId("item-list")).toHaveAttribute("data-count", /^\d+$/);
  await expect(status(page)).toHaveText("");
}

async function openItems(page: Page) {
  await page.goto(`${serviceUrl("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
  await waitForList(page);
}

const isCreate = (request: Request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/items";

// Clicks Add and checks the body of the create request it sends.
async function addAndCheckRequest(page: Page, name: string) {
  const sent = page.waitForRequest(isCreate, { timeout: 5_000 });
  await addButton(page).click();
  expect((await sent).postDataJSON()).toEqual({ name });
}

async function expectRefused(page: Page) {
  await expect(status(page)).toHaveText(TOO_LONG);
  await expect(status(page)).toHaveAttribute("data-state", "error");
}

async function expectAdded(page: Page, name: string) {
  await expect(status(page)).toHaveText(`Added "${name}"`);
  await expect(status(page)).toHaveAttribute("data-state", "ok");
}

test("a 101-character name shows the length error and adds no item", async ({ page, prefix }) => {
  await openItems(page);
  await nameInput(page).fill(prefix.padEnd(101, "a"));
  await addButton(page).click();
  await expectRefused(page);
  // By its start, so a shortened copy of the name would be found too.
  await expect(itemsStarting(page, prefix)).toHaveCount(0);
  await page.reload();
  await waitForList(page);
  await expect(itemsStarting(page, prefix)).toHaveCount(0);
});

test("the page refuses a 101-character name without sending a create request", async ({ page, prefix }) => {
  const creates: unknown[] = [];
  page.on("request", (request) => {
    if (isCreate(request)) creates.push(request.postDataJSON());
  });
  await openItems(page);
  await nameInput(page).fill(prefix.padEnd(101, "a"));
  await nameInput(page).press("Enter");
  await expectRefused(page);
  expect(creates).toEqual([]);

  // An accepted name is seen by the same listener, and is the only one sent.
  const short = `${prefix}short`;
  await nameInput(page).fill(short);
  await nameInput(page).press("Enter");
  await expectAdded(page, short);
  expect(creates).toEqual([{ name: short }]);
});

test("a refused name stays in the box and can be shortened and added", async ({ page, prefix }) => {
  const tooLong = prefix.padEnd(101, "a");
  const shortened = tooLong.slice(0, 100);
  await openItems(page);
  await nameInput(page).fill(tooLong);
  await addButton(page).click();
  await expectRefused(page);
  await expect(nameInput(page)).toHaveValue(tooLong);
  await expect(addButton(page)).toBeEnabled();

  await nameInput(page).press("End");
  await nameInput(page).press("Backspace");
  await addAndCheckRequest(page, shortened);
  await expectAdded(page, shortened);
  await expect(nameInput(page)).toHaveValue("");
  await expect(itemNamed(page, shortened)).toHaveCount(1);
});

test("a name of exactly 100 characters is added and listed in full", async ({ page, prefix }) => {
  const name = `${prefix.padEnd(99, "b")}z`;
  await openItems(page);
  await nameInput(page).fill(name);
  await addAndCheckRequest(page, name);
  await expectAdded(page, name);
  await expect(itemNamed(page, name)).toHaveCount(1);
  await page.reload();
  await waitForList(page);
  await expect(itemNamed(page, name)).toHaveCount(1);
});

test("spaces around a 100-character name do not count towards the limit", async ({ page, prefix }) => {
  const name = `${prefix.padEnd(99, "c")}z`;
  await openItems(page);
  await nameInput(page).fill(`   ${name}   `);
  await addAndCheckRequest(page, name);
  await expectAdded(page, name);
  // Read raw: a text assertion ignores the spaces around the name.
  await expect.poll(() => itemsStarting(page, prefix).allTextContents()).toEqual([name]);
});

test("an ordinary name is added, the box cleared and the total refreshed", async ({ page, prefix }) => {
  const name = `${prefix}Widget`;
  const total = page.getByTestId("item-count");
  await openItems(page);
  await expect(total).toHaveAttribute("data-state", "ok");
  const before = Number(await page.getByTestId("item-count-value").textContent());

  await nameInput(page).fill(name);
  const refreshed = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/items/count");
  await addAndCheckRequest(page, name);
  await expectAdded(page, name);
  await expect(itemNamed(page, name)).toHaveCount(1);
  await expect(nameInput(page)).toHaveValue("");

  const { count } = await (await refreshed).json();
  expect(count).toBeGreaterThan(before);
  await expect(page.getByTestId("item-count-value")).toHaveText(String(count));
  await expect(total).toHaveAttribute("data-state", "ok");
});

test("journey: add an item after its name is refused as too long", async ({ page, prefix }) => {
  const tooLong = `${prefix.padEnd(99, "j")}zx`;
  const shortened = tooLong.slice(0, 100);

  await test.step("1. open the Items page", async () => {
    await openItems(page);
    await expect.soft(page.getByRole("heading", { name: "Items", exact: true })).toBeVisible();
    await expect.soft(page.getByTestId("add-item-form")).toBeVisible();
    await expect.soft(page.getByTestId("item-count")).toHaveText(/^Total items: \d+$/);
  });

  await test.step("2. submit a 101-character name", async () => {
    await nameInput(page).fill(tooLong);
    await addButton(page).click();
    await expect.soft(status(page)).toHaveText(TOO_LONG);
    await expect.soft(status(page)).toHaveAttribute("data-state", "error");
    await expect.soft(itemsStarting(page, prefix)).toHaveCount(0);
    await expect.soft(nameInput(page)).toHaveValue(tooLong);
  });

  await test.step("3. delete the last character and submit again", async () => {
    await nameInput(page).press("End");
    await nameInput(page).press("Backspace");
    await addAndCheckRequest(page, shortened);
    await expect.soft(status(page)).toHaveText(`Added "${shortened}"`);
    await expect.soft(status(page)).toHaveAttribute("data-state", "ok");
    await expect.soft(nameInput(page)).toHaveValue("");
    await expect.soft(itemNamed(page, shortened)).toHaveCount(1);
  });

  await test.step("4. reload the page", async () => {
    await page.reload();
    await waitForList(page);
    await expect.soft(itemNamed(page, shortened)).toHaveCount(1);
    await expect.soft(itemNamed(page, tooLong)).toHaveCount(0);
  });
});
