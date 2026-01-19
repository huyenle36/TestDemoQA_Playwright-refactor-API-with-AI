import type { Page } from '@playwright/test';
import { BasePage } from './base-page';

export class BookStorePage extends BasePage {
  readonly searchInput: ReturnType<Page['locator']>;

  constructor() {
    super();
    this.searchInput = this.page.locator('input[id="searchBox"]');
  }

  async goto() {
    await this.page.goto('/books');
    await this.page.waitForSelector('input[id="searchBox"]', { state: 'visible', timeout: 10000 });
  }

  async search(query: string) {
    await this.searchInput.fill(query);
    // Wait for the book list to update after search
    await this.page.waitForSelector('[role="row"] a', { state: 'visible', timeout: 5000 });
  }

  async getBookTitles(): Promise<string[]> {
    return this.page.locator('[role="row"] a').allTextContents();
  }
}
