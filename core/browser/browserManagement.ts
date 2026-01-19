import { Page } from '@playwright/test';

export class BrowserManagement {
  private static currentPage: Page | undefined;

  static setCurrentPage(page: Page): void {
    this.currentPage = page;
  }

  static getCurrrentPage(): Page {
    if (!this.currentPage) {
      throw new Error('Current page is not set. Make sure to set it in fixtures before using page objects.');
    }
    return this.currentPage;
  }
}
