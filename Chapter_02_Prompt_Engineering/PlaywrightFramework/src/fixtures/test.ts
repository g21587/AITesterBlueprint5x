import { test as base, expect } from '@playwright/test';
import { ForgotPasswordPage, LoginPage } from '../pages/LoginPage';

type Pages = {
  loginPage: LoginPage;
  forgotPasswordPage: ForgotPasswordPage;
};

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await use(loginPage);
  },
  forgotPasswordPage: async ({ page }, use) => {
    await use(new ForgotPasswordPage(page));
  },
});

export { expect };
