# VWO Login Playwright Framework

TypeScript end-to-end checks for the verified VWO login and password-reset UI. UI controls are located with XPath selectors inspected against the live page. Authentication tests are restricted to an explicitly configured non-production host.

## Setup

```sh
npm install
npx playwright install
cp .env.example .env
```

Keep authentication values out of source control. Configure a dedicated test account in `.env` only when testing against an authorized non-production environment. Set `ALLOW_AUTH_ATTEMPTS=true` and `BASE_URL` to that environment; the valid- and invalid-credential tests otherwise skip. The project does not submit credentials to the production login.

## Run

```sh
npm test
npm run test:valid
npm run test:invalid
npm run test:headed
npm run test:debug
npm run build
```

`npm run test:headed` runs the Chromium project with a visible browser. `npm test` runs the configured Chromium, Firefox, and WebKit projects.

## Allure

Playwright writes results to `allure-results` when tests run. Generate and open the HTML report with:

```sh
npm run report:allure
npm run report:allure:open
```

Screenshots, traces, and video are retained on test failure under `test-results`. The automated UI checks do not establish server-side security, session security, rate limiting, or other backend guarantees.
