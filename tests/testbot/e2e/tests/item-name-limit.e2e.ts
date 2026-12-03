import { test, expect, checkRequestPayload } from '@skyramp/skyramp';
import { ItemsPage } from '../pages/items-page';
import { deleteItemsNamed, uniqueName } from '../support/items-api';

test.describe('journey: try to add an item with a name that is too long', () => {
  const name = uniqueName(51);

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, name);
  });

  test('a 51-character name is refused with the API error and the list and count stay as they were', async ({ page }) => {
    const items = new ItemsPage(page);
    let countBefore = '';
    let listCountBefore = '';
    let apiError = '';

    await test.step('1. open the items page and wait for the list and count', async () => {
      await items.page.goto('/');
      await items.waitLoaded();
      await expect.soft(items.nameInput).toBeVisible();
      await expect.soft(items.nameInput).toHaveValue('');
      await expect.soft(items.addButton).toBeVisible();
      await expect.soft(items.countValue).toHaveText(/^\d+$/);
      countBefore = (await items.countValue.textContent()) ?? '';
      listCountBefore = (await items.list.getAttribute('data-count')) ?? '';
    });

    await test.step('2. type a 51-character name and submit the form', async () => {
      await items.nameInput.fill(name);
      const responsePromise = items.page.waitForResponse(
        (r) => r.url().endsWith('/api/items') && r.request().method() === 'POST',
      );
      await items.addButton.click();
      const response = await responsePromise;
      checkRequestPayload(response.request().postDataJSON(), { name });
      apiError = (await response.json()).error;
      expect.soft(response.status()).toBe(400);
      expect.soft(apiError).toMatch(/name.*at most 50 characters/);
      await expect.soft(items.status).toHaveAttribute('data-state', 'error');
      await expect.soft(items.status).toHaveText(`Failed to add item: ${apiError}`);
    });

    await test.step('3. the list and count are unchanged after the refusal', async () => {
      await expect.soft(items.itemsNamed(name)).toHaveCount(0);
      await expect.soft(items.list).toHaveAttribute('data-count', listCountBefore);
      await expect.soft(items.countValue).toHaveText(countBefore);
      await expect.soft(items.nameInput).toHaveValue(name);
      await items.page.reload();
      await expect(items.list).toHaveAttribute('data-count', /^\d+$/);
      await expect(items.itemsNamed(name)).toHaveCount(0);
    });
  });
});
