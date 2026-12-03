import { expect, newSkyrampPlaywrightPage } from '@skyramp/skyramp';
import type { Locator, Page } from '@playwright/test';

/** The frontend's items page (/): the add-item form, the status area, the item list and the item count. */
export class ItemsPage {
  readonly page: Page;
  readonly nameInput: Locator;
  readonly addButton: Locator;
  readonly status: Locator;
  readonly list: Locator;
  readonly count: Locator;
  readonly countValue: Locator;

  constructor(page: Page) {
    this.page = newSkyrampPlaywrightPage(page);
    this.nameInput = this.page.getByTestId('item-name-input');
    this.addButton = this.page.getByTestId('add-item-submit');
    this.status = this.page.getByTestId('status');
    this.list = this.page.getByTestId('item-list');
    this.count = this.page.getByTestId('item-count');
    this.countValue = this.page.getByTestId('item-count-value');
  }

  /** Opens the page and waits until the list and the item count have loaded. */
  async open(): Promise<void> {
    await this.page.goto('/');
    await this.waitLoaded();
  }

  /** Waits until the list and the item count have loaded. */
  async waitLoaded(): Promise<void> {
    await expect(this.count).toHaveAttribute('data-state', 'ok');
    await expect(this.list).toHaveAttribute('data-count', /^\d+$/);
  }

  /** The list entries whose text is exactly this name. */
  itemsNamed(name: string): Locator {
    return this.list.getByTestId('item').filter({ hasText: new RegExp(`^${name}$`) });
  }
}
