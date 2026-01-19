import { Page } from '@playwright/test';
import { BrowserManagement } from '../core/browser/browserManagement';

export class BasePage {
  protected page: Page;

  constructor() {
    this.page = BrowserManagement.getCurrrentPage();
  }
}
