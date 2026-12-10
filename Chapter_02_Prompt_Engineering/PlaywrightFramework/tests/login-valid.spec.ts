import { test, expect } from '../src/fixtures/test';
import { canRunAuthenticationTests, testData } from '../src/utils/testData';

const validEmail = process.env.VWO_VALID_EMAIL;
const validPassword = process.env.VWO_VALID_PASSWORD;

test.describe('Login page', () => {
  test('shows the login form and supporting actions', async ({ page, loginPage }) => {
    await expect(page).toHaveTitle('Login - Wingify');
    await loginPage.expectLoginFormVisible();
    await expect(loginPage.forgotPasswordButton).toBeVisible();
    await expect(loginPage.freeTrialLink).toHaveAttribute(
      'href',
      /wingify\.com\/free-trial\//,
    );
  });

  test('keeps the password masked until visibility is toggled', async ({ loginPage }) => {
    await loginPage.password.fill(testData.passwordVisibilityValue);
    await expect(loginPage.password).toHaveAttribute('type', 'password');

    await loginPage.togglePasswordVisibility();
    await expect(loginPage.password).toHaveAttribute('type', 'text');

    await loginPage.togglePasswordVisibility();
    await expect(loginPage.password).toHaveAttribute('type', 'password');
  });

  test('allows Remember me to be checked and unchecked', async ({ loginPage }) => {
    await expect(loginPage.rememberMe).not.toBeChecked();
    await loginPage.rememberMeLabel.click();
    await expect(loginPage.rememberMe).toBeChecked();
    await loginPage.rememberMeLabel.click();
    await expect(loginPage.rememberMe).not.toBeChecked();
  });

  test('signs in with an authorized test account', async ({ page, loginPage }) => {
    test.skip(
      !canRunAuthenticationTests() || !validEmail || !validPassword,
      'Use a non-production BASE_URL, set ALLOW_AUTH_ATTEMPTS=true, and configure a dedicated authorized test account.',
    );

    await loginPage.enterCredentials(validEmail!, validPassword!);
    await loginPage.signIn();
    await expect(page).toHaveURL(/#\/dashboard/);
  });
});
