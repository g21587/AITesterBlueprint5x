import { test, expect } from '../src/fixtures/test';
import { canRunAuthenticationTests, testData } from '../src/utils/testData';

test.describe('Login validation and recovery', () => {
  test('opens the password reset form without submitting credentials', async ({
    page,
    loginPage,
    forgotPasswordPage,
  }) => {
    await loginPage.openForgotPassword();

    await expect(page).toHaveURL(/#\/forgot-password$/);
    await forgotPasswordPage.expectVisible();
    await expect(forgotPasswordPage.backButton).toBeVisible();
  });

  test('rejects a malformed email in the password reset form', async ({
    loginPage,
    forgotPasswordPage,
  }) => {
    await loginPage.openForgotPassword();
    await forgotPasswordPage.email.fill(testData.malformedEmail);
    await forgotPasswordPage.resetButton.focus();

    await expect(forgotPasswordPage.invalidEmailMessage).toBeVisible();
  });

  test('rejects empty credentials in an authorized non-production environment', async ({
    page,
    loginPage,
  }) => {
    test.skip(
      !canRunAuthenticationTests(),
      'Use a non-production BASE_URL and set ALLOW_AUTH_ATTEMPTS=true.',
    );

    await loginPage.signIn();

    await expect(page).toHaveURL(/#\/login$/);
    await loginPage.expectLoginFormVisible();
  });

  test('rejects an empty email when a test password is supplied', async ({
    page,
    loginPage,
  }) => {
    test.skip(
      !canRunAuthenticationTests() || !process.env.VWO_VALID_PASSWORD,
      'Use a non-production BASE_URL, set ALLOW_AUTH_ATTEMPTS=true, and configure VWO_VALID_PASSWORD.',
    );

    await loginPage.password.fill(process.env.VWO_VALID_PASSWORD!);
    await loginPage.signIn();

    await expect(page).toHaveURL(/#\/login$/);
    await loginPage.expectLoginFormVisible();
  });

  test('rejects an empty password when a test email is supplied', async ({
    page,
    loginPage,
  }) => {
    test.skip(
      !canRunAuthenticationTests() || !process.env.VWO_VALID_EMAIL,
      'Use a non-production BASE_URL, set ALLOW_AUTH_ATTEMPTS=true, and configure VWO_VALID_EMAIL.',
    );

    await loginPage.email.fill(process.env.VWO_VALID_EMAIL!);
    await loginPage.signIn();

    await expect(page).toHaveURL(/#\/login$/);
    await loginPage.expectLoginFormVisible();
  });

  test('rejects invalid credentials in an authorized non-production environment', async ({
    page,
    loginPage,
  }) => {
    test.skip(
      !canRunAuthenticationTests() ||
        !process.env.VWO_INVALID_EMAIL ||
        !process.env.VWO_INVALID_PASSWORD,
      'Use a non-production BASE_URL, set ALLOW_AUTH_ATTEMPTS=true, and configure dedicated invalid test credentials.',
    );

    await loginPage.enterCredentials(
      process.env.VWO_INVALID_EMAIL!,
      process.env.VWO_INVALID_PASSWORD!,
    );
    await loginPage.signIn();

    await expect(page).toHaveURL(/#\/login$/);
    await loginPage.expectLoginFormVisible();
  });
});
