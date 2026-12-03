import { test, expect, checkRequestPayload } from '@skyramp/skyramp';
import { ItemsPage } from '../pages/items-page';
import { deleteItemsNamed, uniqueName } from '../support/items-api';

test.describe('items page: over-long item name', () => {
  const name = uniqueName(51);

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, name);
  });

  test('shows the API error in the status area and adds nothing when a 51-character name is refused', async ({ page }) => {
    const items = new ItemsPage(page);
    await items.open();
    const countBefore = await items.countValue.textContent();
    const listCountBefore = await items.list.getAttribute('data-count');

    await items.nameInput.fill(name);
    const responsePromise = items.page.waitForResponse(
      (r) => r.url().endsWith('/api/items') && r.request().method() === 'POST',
    );
    await items.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name });
    expect(response.status()).toBe(400);
    const apiError: string = (await response.json()).error;
    expect(apiError).toMatch(/name.*at most 50 characters/);

    await expect(items.status).toHaveAttribute('data-state', 'error');
    await expect(items.status).toHaveText(`Failed to add item: ${apiError}`);
    await expect(items.nameInput).toHaveValue(name);
    await expect(items.itemsNamed(name)).toHaveCount(0);
    await expect(items.list).toHaveAttribute('data-count', listCountBefore ?? '');
    await expect(items.countValue).toHaveText(countBefore ?? '');
  });
});
