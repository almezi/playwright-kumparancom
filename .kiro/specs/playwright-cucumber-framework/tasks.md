# Implementation Plan: Playwright Cucumber Framework

## Overview

Build the TypeScript project skeleton, then the support modules, then the page objects and TC-001. Then align with the `data-qa-id` locator strategy, the Scenario_Fixture, and the execution strategy for parallel runs, cleanup, timeouts, retries, and flaky tests. Then implement the remaining Automated_Test_Cases by feature file, then documentation and final verification.

## Tasks

- [x] 1. Initialize the project
  - [x] 1.1 Create `package.json`, `tsconfig.json`, `.gitignore`, and `.env.example`
    - Dependencies: `playwright`, `@cucumber/cucumber`, `ts-node`, `typescript`, `dotenv`, `cross-env`, `vitest`
    - Add the npm scripts `test`, `test:desktop`, `test:mobile`, `test:stealth`, `test:tag`, and `unit`
    - Ignore `node_modules`, `reports`, and `.env`
    - List `BASE_URL`, `HEADLESS`, `TIMEOUT_MS`, `PROFILE`, `STEALTH`, `CHROME_PATH`, `RETRY`, `KQ_EMAIL`, and `KQ_PASSWORD` in `.env.example`
    - _Requirements: 1.2, 1.3, 1.4, 7.3, 7.4, 10.1_
  - [x] 1.2 Create the directory layout and `cucumber.js`
    - Create `src/features`, `src/steps`, `src/pages`, `src/support`, `src/data`, and `tests/unit`
    - Configure `requireModule`, `require`, `paths`, the HTML and JSON formats, `tags: 'not @blocked'`, and `retry`
    - _Requirements: 1.1, 2.1, 2.6, 10.6_

- [x] 2. Implement configuration, profiles, properties, and credentials
  - [x] 2.1 Implement `src/support/config.ts`
    - Read `BASE_URL`, `HEADLESS`, `TIMEOUT_MS`, `PROFILE`, `STEALTH`, `CHROME_PATH`, and `RETRY` with defaults
    - _Requirements: 7.1, 7.2, 3.4_
  - [x] 2.2 Implement `src/support/profiles.ts`
    - Define `desktop` (1366x768) and `mobile` (iPhone 16) profiles and throw on an unknown name
    - _Requirements: 3.1, 3.2, 3.3, 3.5_
  - [x] 2.3 Implement `src/support/properties.ts` with `get`, `getList`, and the env override
    - Parse `key=value`, skip comments and blank lines, throw on a missing key
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.8_
  - [x] 2.4 Create the single `test-data.properties` file
    - Include every key from the design Data Models section, with desktop and mobile host keys separate
    - _Requirements: 4.1, 4.7, 4.9_
  - [x] 2.5 Implement `src/support/credentials.ts`
    - Read `KQ_EMAIL` and `KQ_PASSWORD`, return `undefined` when missing, and provide a redaction helper
    - _Requirements: 10.1, 10.4, 10.5_
  - [x] 2.6 Write unit tests for config, profiles, properties, and credentials
    - Cover defaults, unknown profile, comment handling, env override, list parsing, the missing key error, and redaction
    - _Requirements: 3.4, 3.5, 4.2, 4.4, 4.5, 4.8, 10.4, 10.5_

- [x] 3. Checkpoint
  - Run `npm run unit` and confirm all unit tests pass. Ask the user if questions arise.

- [x] 4. Implement browser launching
  - [x] 4.1 Implement the standard launch path in `src/support/browserLauncher.ts`
    - Launch Chromium and create a context with the profile options
    - _Requirements: 3.3, 6.8, 2.2_
  - [x] 4.2 Implement `src/support/stealthChrome.ts`
    - Locate Chrome, spawn it with a debugging port and no automation flag, poll for readiness, and attach over CDP
    - Create the context with the profile options and clean up the process and temp directory on close
    - Throw clear errors for a missing Chrome and a CDP failure
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

- [x] 5. Implement the Cucumber world and hooks
  - [x] 5.1 Implement `src/support/world.ts` and `src/support/hooks.ts`
    - Launch a session in `Before`, skip scenarios whose profile tag does not match, skip `@requires-account` scenarios when credentials are missing, attach a screenshot on failure, and close the session in `After`
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 3.6, 10.4_

- [x] 6. Implement page objects and TC-001
  - [x] 6.1 Implement `BasePage.ts` and `HomePage.ts`
    - `BasePage` exposes `profileName`, `goto`, and `title`
    - _Requirements: 3.7, 5.1, 5.2_
  - [x] 6.2 Implement `common.steps.ts`, `home.steps.ts`, and the TC-001 scenario in `home.feature`
    - Resolve property keys through the Properties_Loader and keep locators out of steps
    - _Requirements: 4.6, 5.3, 8.1, 8.2, 9.1, 9.3_

- [x] 7. Checkpoint
  - Run TC-001 under `desktop` and `mobile`. Ask the user if questions arise.

- [x] 8. Align with the locator, fixture, and execution strategy
  - [x] 8.1 Survey `data-qa-id` attributes and write `docs/locator-map.md`
    - Load the home, `/channel/news`, first article, `/login`, and `/halaman-tidak-ada-xyz` pages under the `desktop` and `mobile` profiles with a throwaway script outside the repo
    - Record every `data-qa-id` per page and profile, and note whether `data-testid`, `data-test`, or `data-qa` exist
    - Write one row per element the scenarios use: page, element, desktop `data-qa-id`, mobile `data-qa-id`, and the Fallback_Locator from the Locator_Fallback_Chain
    - _Requirements: 12.8_
  - [x] 8.2 Add the `data-qa-id` locator helpers and set the test id attribute
    - Call `selectors.setTestIdAttribute('data-qa-id')` in `BeforeAll`
    - Add `qa(id)` and `qaOr(id, fallback)` to `BasePage`, with a profile-specific id form `{ desktop, mobile }`
    - _Requirements: 12.1, 12.2, 12.5, 12.6_
  - [x] 8.3 Refactor the existing page objects to the locator strategy
    - Update `HomePage.ts`, `ArticlePage.ts`, `ChannelPage.ts`, and `NavigationPage.ts` to use `qa` or `qaOr` where the Locator_Map lists a `data-qa-id`
    - Use the Locator_Fallback_Chain elsewhere, with a fallback comment on each locator, and no XPath or generated class names
    - Re-run TC-001 under `desktop` and `mobile`
    - _Requirements: 12.2, 12.3, 12.4, 12.7_
  - [x] 8.4 Extend config and runner settings for parallel runs and timeouts
    - Add `PARALLEL` (default 2) and `STEP_TIMEOUT_MS` (default 60000) to `config.ts` with fallback on invalid values, and add both to `.env.example`
    - Update `cucumber.js`: add `parallel` and the `message:reports/messages.ndjson` format, and remove `publishQuiet`
    - Add the npm script `flaky` (a `test:parallel` script was added here and later removed; `PARALLEL` covers it)
    - Extend `config.test.ts` for the new settings
    - _Requirements: 14.1, 14.2, 14.4, 14.5_
  - [x] 8.5 Harden the Scenario_Fixture in `world.ts` and `hooks.ts`
    - Add `loggedIn` and a lazy `pages` accessor to the World, and keep only immutable config and profile at module level
    - Set the Cucumber step timeout from `STEP_TIMEOUT_MS`
    - Start tracing in `Before`. On failure, save the trace under `reports/traces/` and attach it with the screenshot
    - In `After`, log out when `loggedIn` is true, then close the session, with each cleanup step in its own `try`
    - _Requirements: 13.1, 13.2, 13.3, 13.6, 13.9, 14.3, 14.9_
  - [x] 8.6 Implement `scripts/flakySummary.ts` with a pure `findFlaky` function and unit tests
    - Group attempts by pickle, report scenarios that failed and then passed, with the `@TC-xxx` tag and attempt count, and write `reports/flaky.json`
    - Exit 0 with a message when `messages.ndjson` is missing
    - Write `tests/unit/flakySummary.test.ts`
    - _Requirements: 14.10_

- [x] 9. Checkpoint
  - Run `npm run unit`, then TC-001 under `desktop` and `mobile` and with `PARALLEL=2`, and run `npm run flaky`. Ask the user if questions arise.

- [x] 10. Implement the remaining Automated_Test_Cases
  - Files for 10.1 to 10.5 already exist from an interrupted run. Verify and finish them instead of rewriting them.
  - Every new locator follows the Locator_Map and the locator strategy, steps use auto-waiting or `expect.poll` instead of fixed sleeps, and step text is unique across all step files.
  - [x] 10.1 Complete `home.feature`: TC-002, TC-027 tagged `@flaky`, TC-029
    - _Requirements: 9.4, 9.23, 9.25, 12.2, 12.3, 14.6, 14.8_
  - [x] 10.2 Implement `article.feature` with `ArticlePage.ts` and `article.steps.ts`: TC-003 tagged `@flaky`, TC-013, TC-017, TC-024
    - _Requirements: 9.5, 9.13, 9.15, 9.22, 12.2, 12.3, 14.8_
  - [x] 10.3 Implement `navigation.feature` and `navigation.steps.ts`: TC-009, TC-012, TC-028
    - TC-009 creates its own contexts inside the scenario and closes them in the same scenario
    - _Requirements: 9.9, 9.12, 9.24, 12.2, 12.3, 13.9_
  - [x] 10.4 Implement `channels-sections.feature` with `ChannelPage.ts`: TC-010, TC-011, TC-016
    - _Requirements: 9.10, 9.11, 9.14, 12.2, 12.3_
  - [x] 10.5 Implement `security.feature` and `security.steps.ts`: TC-004, TC-005, TC-006, TC-023
    - TC-006 relies on the clean context from the Scenario_Fixture
    - _Requirements: 9.6, 9.7, 9.8, 9.21, 13.1_
  - [x] 10.6 Implement `login.feature` with `LoginPage.ts` and `login.steps.ts`: TC-020, TC-021 tagged `@flaky`, TC-022, TC-036, and TC-008 tagged `@requires-account` and `@blocked`
    - `LoginPage` provides `login()` and `logout()`. A successful login sets `loggedIn` on the World
    - Outcome: TC-008 is tagged `@blocked` because Cloudflare Turnstile keeps the `/login` submit button disabled in automated browsers, including under `STEALTH=true`. The `logout()` locators were never observed
    - _Requirements: 9.18, 9.19, 9.20, 9.30, 10.2, 12.2, 12.3, 13.5, 13.6, 14.8_
  - [x] 10.7 Implement `resilience.feature` and `resilience.steps.ts`: TC-018, TC-019, TC-035, and TC-026 tagged `@blocked` and `@requires-account`
    - TC-019 registers its abort route on the scenario's own context
    - _Requirements: 9.16, 9.17, 9.29, 10.3, 10.6, 13.7_
  - [x] 10.8 Implement `seo-performance.feature` and `http.steps.ts`: TC-030, TC-031, TC-032
    - _Requirements: 9.26, 9.27, 9.28_
  - [x] 10.9 Confirm every scenario has `@TC-xxx`, a Priority_Tag, and `@flaky` where required, and review the locators
    - Grep `src/pages` for XPath, generated class names, and fallback locators without a comment
    - _Requirements: 9.1, 9.2, 12.4, 12.7, 14.8_

- [x] 11. Documentation and final verification
  - [x] 11.1 Write the README
    - Cover setup, run commands, the properties format, profiles, and credentials
    - Explain the locator strategy and link `docs/locator-map.md`
    - Explain the strategy for parallel execution, data cleanup, timeouts, retries, and flaky tests, including `npm run flaky`
    - List the manual cases and the TC-035 and TC-036 ID mapping
    - Outcome: the README gives a generic reason for each manual case, and the original IDs behind TC-035 and TC-036 are marked "TODO: fill it from the sheet" because the spec doesn't record them
    - State that SeleniumBase CDP Mode is Python-only and describe the CDP-based stealth approach and its limits
    - _Requirements: 1.5, 6.1, 11.1, 11.3, 12.8, 14.11_
  - [x] 11.2 Run the suite under `desktop` and `mobile`, with `PARALLEL=1` and `PARALLEL=2`, and TC-001 under `STEALTH=true`
    - Confirm the results match across worker counts, the HTML, JSON, and message reports are created, `npm run flaky` prints a summary, and no scenario exists for manual cases
    - Outcome: 44 of 45 scenarios passed in every run, and results matched across profiles and worker counts. TC-008 failed in every run (Turnstile), so it was tagged `@blocked`. Site-side 403 and 505 responses passed on retry
    - _Requirements: 2.6, 6.2, 8.2, 11.2, 13.3, 14.3, 14.10_

- [x] 12. Final checkpoint
  - Confirm unit tests and all runs pass. Ask the user if questions arise.
  - Outcome: `vitest` (25 tests) and `tsc --noEmit` are clean, and the default suite (44 scenarios) passes under `desktop` and `mobile`. The first mobile run had two `seo-performance` scenarios fail on 403 for every attempt, and a second run passed

## Notes

- Tasks 1 to 7 are complete. Task 8 changes some of their files (`hooks.ts`, `world.ts`, `BasePage.ts`, `config.ts`, `cucumber.js`) to meet Requirements 12 to 14.
- Task 10 replaces the old tasks 8.1 to 8.9. Its files for 10.1 to 10.5 exist but were never verified.
- Cucumber stays as the BDD layer on the Playwright library. Its hooks and World act as the fixtures.
- `setDefaultTimeout(STEP_TIMEOUT_MS)` runs at module level in `hooks.ts`. Inside `BeforeAll` it was applied too late, so steps kept Cucumber's 5-second default. Step files no longer set their own timeouts.
- Config is parsed once through `getConfig()`, and `cucumber.js` reads `retry` and `parallel` from it.
- Dependencies were upgraded to current stable versions (Playwright 1.66, Cucumber 13, Vitest 5, TypeScript 6.0). TypeScript stays below 7 because `ts-node` needs the JS compiler API. Tooling packages live in `devDependencies`.
- `@blocked` scenarios are TC-008 and TC-026. Both need a login that Cloudflare Turnstile prevents in automated browsers. Run them manually with `--tags "@TC-008"`.
- `reports/messages.ndjson` is overwritten on each run, so `npm run flaky` reflects only the latest run.
- Open items: fill in the original IDs for TC-035 and TC-036 and the per-case reasons for the manual cases in the README.

## Task Dependency Graph

```json
{
"waves": [
  { "id": 0, "tasks": ["1.1"] },
  { "id": 1, "tasks": ["1.2"] },
  { "id": 2, "tasks": ["2.1", "2.2", "2.3", "2.5"] },
  { "id": 3, "tasks": ["2.4", "2.6", "4.1", "4.2"] },
  { "id": 4, "tasks": ["3", "5.1"] },
  { "id": 5, "tasks": ["6.1"] },
  { "id": 6, "tasks": ["6.2"] },
  { "id": 7, "tasks": ["7"] },
  { "id": 8, "tasks": ["8.1", "8.4", "8.6"] },
  { "id": 9, "tasks": ["8.2"] },
  { "id": 10, "tasks": ["8.3", "8.5"] },
  { "id": 11, "tasks": ["9"] },
  { "id": 12, "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "10.7", "10.8"] },
  { "id": 13, "tasks": ["10.9", "11.1"] },
  { "id": 14, "tasks": ["11.2"] },
  { "id": 15, "tasks": ["12"] }
]
}
```
