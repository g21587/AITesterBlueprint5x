export const testData = {
  malformedEmail: 'not-an-email',
  passwordVisibilityValue: 'local-test-value',
} as const;

export function canRunAuthenticationTests(): boolean {
  const baseURL = new URL(process.env.BASE_URL ?? 'https://app.wingify.com');
  const productionHosts = new Set(['app.wingify.com', 'app.vwo.com']);

  return (
    process.env.ALLOW_AUTH_ATTEMPTS === 'true' &&
    !productionHosts.has(baseURL.hostname)
  );
}
