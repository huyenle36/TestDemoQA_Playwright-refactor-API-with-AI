import { test as base, Page } from '@playwright/test';
import { BookStorePage } from '../../page-object/bookStorePage';
import { LoginPage } from '../../page-object/loginPage';
import { ProfilePage } from '../../page-object/profilePage';
import { BrowserManagement } from '../../core/browser/browserManagement';
import loginData from '../../testdata/login.data.json';

type POMFixtures = {
  bookStorePage: BookStorePage;
  loginPage: LoginPage;
  profilePage: ProfilePage;
  authenticatedPage: Page; // Page with user already logged in
};

export const test = base.extend<POMFixtures>({
  bookStorePage: async ({ page }, use) => {
    BrowserManagement.setCurrentPage(page);
    const bookStore = new BookStorePage();
    await use(bookStore);
  },

  loginPage: async ({ page }, use) => {
    BrowserManagement.setCurrentPage(page);
    const loginPage = new LoginPage();
    await use(loginPage);
  },

  profilePage: async ({ page }, use) => {
    BrowserManagement.setCurrentPage(page);
    const profile = new ProfilePage();
    await use(profile);
  },

  authenticatedPage: async ({ page }, use) => {
    // Automatically log in before the test
    BrowserManagement.setCurrentPage(page);
    const loginPage = new LoginPage();
    await loginPage.goto();
    await loginPage.login(loginData.credentials.username, loginData.credentials.password);
    // Navigate to profile after login
    const profilePage = new ProfilePage();
    await profilePage.goto();
    await use(page);
  },
});

export { expect } from '@playwright/test';
