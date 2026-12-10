import { expect, type Locator, type Page } from '@playwright/test';

export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly rememberMe: Locator;
  readonly rememberMeLabel: Locator;
  readonly loginButton: Locator;
  readonly passwordVisibilityButton: Locator;
  readonly forgotPasswordButton: Locator;
  readonly freeTrialLink: Locator;

  constructor(private readonly page: Page) {
    this.email = page.locator(
      "xpath=//form[@id='js-login-form']//input[@id='login-username']",
    );
    this.password = page.locator(
      "xpath=//form[@id='js-login-form']//input[@id='login-password']",
    );
    this.rememberMe = page.locator(
      "xpath=//form[@id='js-login-form']//input[@id='checkbox-remember']",
    );
    this.rememberMeLabel = page.locator(
      "xpath=//form[@id='js-login-form']//label[@for='checkbox-remember']",
    );
    this.loginButton = page.locator(
      "xpath=//form[@id='js-login-form']//button[@id='js-login-btn']",
    );
    this.passwordVisibilityButton = page.locator(
      "xpath=//form[@id='js-login-form']//button[@aria-label='Toggle password visibility']",
    );
    this.forgotPasswordButton = page.locator(
      "xpath=//form[@id='js-login-form']//button[normalize-space()='Forgot Password?']",
    );
    this.freeTrialLink = page.locator(
      "xpath=//a[normalize-space()='Start a free trial']",
    );
  }

  async open(): Promise<void> {
    await this.page.goto('/#/login');
  }

  async expectLoginFormVisible(): Promise<void> {
    await expect(this.email).toBeVisible();
    await expect(this.password).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }

  async enterCredentials(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
  }

  async signIn(): Promise<void> {
    await this.loginButton.click();
  }

  async openForgotPassword(): Promise<void> {
    await this.forgotPasswordButton.click();
  }

  async togglePasswordVisibility(): Promise<void> {
    await this.passwordVisibilityButton.click();
  }
}

export class ForgotPasswordPage {
  readonly email: Locator;
  readonly resetButton: Locator;
  readonly backButton: Locator;
  readonly invalidEmailMessage: Locator;

  constructor(private readonly page: Page) {
    this.email = page.locator(
      "xpath=//form[@id='js-forgot-password-form']//input[@id='forgot-password-username']",
    );
    this.resetButton = page.locator(
      "xpath=//form[@id='js-forgot-password-form']//button[normalize-space()='Reset Password']",
    );
    this.backButton = page.locator(
      "xpath=//form[@id='js-forgot-password-form']//button[normalize-space()='Back']",
    );
    this.invalidEmailMessage = page.locator(
      "xpath=//form[@id='js-forgot-password-form']//span[normalize-space()='Invalid email']",
    );
  }

  async expectVisible(): Promise<void> {
    await expect(this.email).toBeVisible();
    await expect(this.resetButton).toBeVisible();
  }
}
