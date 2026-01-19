import type { Page } from '@playwright/test';
import { BasePage } from './base-page';

export class LoginPage extends BasePage {
  readonly userInput: ReturnType<Page['locator']>;
  readonly passInput: ReturnType<Page['locator']>;
  readonly loginButton: ReturnType<Page['locator']>;

  constructor() {
    super();
    this.userInput = this.page.locator('input[id="userName"]');
    this.passInput = this.page.locator('input[id="password"]');
    this.loginButton = this.page.locator('button[id="login"]');
  }

  async goto() {
    await this.page.goto('/login');
    await this.page.waitForSelector('input[id="userName"]', { state: 'visible', timeout: 10000 });
  }

  async login(username: string, password: string) {
    await this.userInput.fill(username);
    await this.passInput.fill(password);
    await this.loginButton.click();
    try {
      await this.page.waitForNavigation({ timeout: 10000, waitUntil: 'load' });
    } catch (e) {
      await this.page.waitForTimeout(1000);
    }
  }
}
