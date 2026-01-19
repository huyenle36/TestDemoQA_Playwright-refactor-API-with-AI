import type { Page } from '@playwright/test';
import { BasePage } from './base-page';

export class ProfilePage extends BasePage {
  readonly searchInput: ReturnType<Page['locator']>;

  constructor() {
    super();
    this.searchInput = this.page.locator('input[id="searchBox"]');
  }

  async goto() {
    await this.page.goto('/profile');
    await this.page.waitForSelector('input[id="searchBox"]', { state: 'visible', timeout: 10000 });
  }

  async search(query: string) {
    await this.searchInput.fill(query);
    // Wait for either a book row to appear or the 'No rows found' message
    await Promise.race([
      this.page.waitForSelector('[role="row"] a', { state: 'visible', timeout: 5000 }),
      this.page.waitForSelector('text=No rows found', { state: 'visible', timeout: 5000 })
    ]);
  }

  async getBookTitles(): Promise<string[]> {
    return this.page.locator('[role="row"] a').allTextContents();
  }

  async deleteFirstBook() {
    // Click SVG delete icon (recorded selector)
    await this.page.locator('#delete-record-undefined > svg').click();
    // Handle confirmation dialog
    this.page.once('dialog', dialog => {
      console.log(`Dialog message: ${dialog.message()}`);
      dialog.dismiss().catch(() => {});
    });
    // Click OK button in confirmation popup
    await this.page.getByRole('button', { name: 'OK' }).click();
    // Wait for the book to be deleted (wait for row to disappear or reload)
    await this.page.waitForSelector('[role="row"] a', { state: 'detached', timeout: 5000 });
    await this.page.reload();
    await this.page.waitForSelector('input[id="searchBox"]', { state: 'visible', timeout: 10000 });
  }
}
