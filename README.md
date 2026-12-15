# playwright-kumparancom

Playwright, TypeScript and Cucumber BDD tests for kumparan.com. The same scenarios run in a desktop web view and a mobile web view. Test input and expected values live in one properties file.

## Setup

Requirements: Node.js 22 or later. Real Chrome is needed only for stealth mode.

```bash
npm install
npx playwright install chromium
cp .env.example .env   # then adjust values
```

`.env` is git-ignored. Settings are read from environment variables (and `.env`) by `src/support/config.ts`, the single source for both the tests and `cucumber.js`. Invalid values fall back to these defaults:

| Variable | Default | Meaning |
| --- | --- | --- |
| `BASE_URL` | `https://kumparan.com` | Site under test |
| `HEADLESS` | `true` | Run the browser without a window |
| `TIMEOUT_MS` | `30000` | Default timeout for Playwright actions, navigation and assertions (at least 1) |
| `STEP_TIMEOUT_MS` | `60000` | Cucumber step timeout (at least 1) |
| `PROFILE` | `desktop` | `desktop` or `mobile` |
| `STEALTH` | `false` | `true` attaches to a real Chrome over CDP |
| `CHROME_PATH` | empty | Chrome executable path, used when `STEALTH=true` |
| `RETRY` | `1` | Retries of a failed scenario |
| `PARALLEL` | `2` | Number of Cucumber workers (at least 1) |
| `KQ_EMAIL`, `KQ_PASSWORD` | empty | Credentials for `@requires-account` scenarios |

## Run commands

| Command | What it does |
| --- | --- |
| `npm test` | All scenarios (excludes `@blocked`) with the settings from `.env` |
| `npm run test:desktop` | Desktop profile |
| `npm run test:mobile` | Mobile profile |
| `npm run test:stealth` | Run with `STEALTH=true` |
| `npm run test:tag -- "@smoke"` | Run scenarios that match a tag expression, for example `"@P0 and not @flaky"` |
| `npm run flaky` | Print the flaky summary of the last run |
| `npm run unit` | Unit tests (Vitest) for config, profiles, properties, credentials and the flaky summary |

Reports are written to `reports/`: `cucumber.html`, `cucumber.json`, `messages.ndjson`, failure traces in `reports/traces/`, and `flaky.json` after `npm run flaky`.

Scenario tags: `@TC-xxx` (test case ID), `@P0`/`@P1`/`@P2` (priority), `@desktop`/`@mobile` (run only with that profile), `@sanity`/`@regression`/`@integration` (test type, one per scenario), `@flaky`, `@requires-account`, `@blocked`. For example, `npm run test:tag -- "@sanity"`.

## Profiles

`PROFILE` selects the viewport profile. An unknown value stops the run with an error that lists the valid profiles.

- `desktop`: 1366x768 viewport with a desktop Chrome user agent. This is the default.
- `mobile`: the Playwright iPhone 16 device descriptor, with touch enabled.

Scenarios tagged `@desktop` or `@mobile` are skipped under the other profile.

## Test data (properties)

All inputs and expected values are in `src/data/test-data.properties`, with a `# ===== INPUT VALUES =====` section and a `# ===== EXPECTED OUTPUT VALUES =====` section.

- Format: `key=value` per line. Blank lines and lines that start with `#` are ignored.
- Feature files pass keys as step parameters (for example `"long.path.length"`), and step definitions resolve them through the properties loader.
- A missing key throws an error that names the key and the file.
- An environment variable overrides a key: use the key in upper case with dots replaced by underscores (`home.host.mobile` becomes `HOME_HOST_MOBILE`).
- Comma-separated values can be read as a trimmed list.
- Desktop and mobile expected values that differ use separate keys, such as `home.host.desktop` and `home.host.mobile`.
- The file is read-only during a run.

## Credentials

Scenarios tagged `@requires-account` (TC-008) need an account:

```bash
KQ_EMAIL=you@example.com
KQ_PASSWORD=secret
```

Put them in `.env` or export them in the shell. They are never stored in the properties file or any committed file, and they are masked in logs and reports. If either is missing, `@requires-account` scenarios are skipped and the reason is printed.

TC-008 (logout ends the session) is tagged `@blocked` and `@requires-account`. Cloudflare Turnstile keeps the `/login` submit button disabled in automated browsers, so the login step cannot complete, and the default run excludes it. This is the same limitation as TC-026. To try it, pass `--tags "@TC-008"` with credentials set.

TC-026 (kumparanPLUS paywall with a free account) is tagged `@blocked` and `@requires-account`. No test account was available when the Test_Case_Sheet was written, so the default run excludes it (`tags: 'not @blocked'` in `cucumber.js`). To run it, supply credentials and pass `--tags "@TC-026"`.

## Locator strategy

Page objects in `src/pages` navigate with paths relative to `BASE_URL` (set as the context `baseURL`) and locate elements in this order:

1. `data-qa-id`. The Playwright test id attribute is set to `data-qa-id` before any scenario runs, so `BasePage.qa(id)` is `page.getByTestId(id)`.
2. When an element has no `data-qa-id`, the first applicable entry of the fallback chain: ARIA role with accessible name, label or placeholder, visible text, a stable attribute (`href`, `name`, `type`, meta `property`), then scoped CSS.
3. When a `data-qa-id` may be missing on one profile, `BasePage.qaOr(id, fallback)` combines both so either matches.
4. When desktop and mobile use different ids for the same element, the id form `{ desktop, mobile }` selects the value for the active profile.

Each fallback locator has a comment saying the `data-qa-id` was not found. XPath and generated class names are not used. Step definitions contain no raw locators.

The per-page, per-profile list of elements, ids and fallbacks is in [docs/locator-map.md](docs/locator-map.md).

## Execution strategy

**Parallel execution.** `PARALLEL` (default 2) is passed to the Cucumber `parallel` option. Each worker is a separate process with its own browser. Scenarios share no mutable state, so they can run in any order and with any worker count.

**Isolation and data cleanup.** Each scenario gets its own World, browser, and context with no cookies, local storage, or session storage. Network routes are registered on that scenario's context only. A scenario that logs in does so inside its own context and logs out in `After` before the context closes. In `After`, each cleanup step (logout, tracing, context, browser, temporary directory) runs in its own `try`, so one failure does not skip the others, whether the scenario passed or failed. In stealth mode each scenario starts its own Chrome with its own debugging port and temporary user data directory, and both are removed afterward.

**Timeouts.** `TIMEOUT_MS` (default 30000) is the default for Playwright actions, navigation and assertions. `STEP_TIMEOUT_MS` (default 60000) is the Cucumber step timeout, set once with `setDefaultTimeout` in `src/support/hooks.ts`; step definitions do not set their own. Invalid values, and `0`, fall back to the defaults. Steps wait with auto-waiting or polling assertions (`expect.poll`) and never use fixed sleeps.

**Retries.** A failed scenario is retried up to `RETRY` times (default 1), each time in a new fixture. On failure the report gets a screenshot and a Playwright trace (also saved under `reports/traces/`). Open a trace with `npx playwright show-trace <file>`.

**Flaky tests.** TC-003, TC-021 and TC-027 are tagged `@flaky` because they were unstable on the first manual run. A scenario that fails and then passes on retry counts as flaky. After a run, `npm run flaky` reads `reports/messages.ndjson`, prints each flaky scenario with its test case ID and attempt count, and writes `reports/flaky.json`. If the messages file does not exist it prints a message and exits 0.

## Manual test cases

These cases have status Skipped in the Test_Case_Sheet. They have no scenarios and do not run.

| ID | Reason |
| --- | --- |
| TC-007 | Skipped in the Test_Case_Sheet; kept manual. |
| TC-014 | Skipped in the Test_Case_Sheet; kept manual. |
| TC-015 | Skipped in the Test_Case_Sheet; kept manual. |
| TC-033 | Skipped in the Test_Case_Sheet; kept manual. |
| TC-034 | Skipped in the Test_Case_Sheet; kept manual. |

> The specification records only the Skipped status for these cases, not a per-case reason. Replace the entries above with the sheet's reason text if you need it.

## Duplicate test case IDs

The Test_Case_Sheet has two P2 cases whose IDs duplicate IDs already used in the sheet. To keep scenario tags unique, they are tagged as follows.

| Tag | Case | Original ID in the sheet |
| --- | --- | --- |
| `@TC-035` | Very long URL path (2,000 chars) | An ID already used by another case (the exact original ID is not recorded in the spec; TODO: fill it from the sheet) |
| `@TC-036` | Login accepts a 5,000-char email without crash | An ID already used by another case (the exact original ID is not recorded in the spec; TODO: fill it from the sheet) |

## Stealth mode

`STEALTH=true` (or `npm run test:stealth`) makes the framework spawn a locally installed Chrome with a remote debugging port and without Playwright's default automation flags, then attach with `chromium.connectOverCDP`. The selected profile is applied to the attached context. Set `CHROME_PATH` if Chrome is not found automatically. If Chrome is missing or the CDP connection fails, the run stops with an error that states the cause. The Chrome process ends with the scenario.

SeleniumBase CDP Mode is a Python tool. It is not imported or used by this TypeScript project. This project uses the same general idea (real Chrome driven over CDP) with Playwright.

Limits:

- It lowers the chance of being flagged as automation. It does not guarantee that bot detection will not block a request.
- It needs Chrome installed locally. It does not use the Playwright-managed Chromium.
- Headless Chrome can still be detected by some checks. Set `HEADLESS=false` if a site blocks headless runs.
- Each scenario starts its own Chrome, so stealth runs are slower and use more memory with higher `PARALLEL` values.

## Project layout

```
src/features   Gherkin feature files
src/steps      step definitions (no raw locators)
src/pages      page objects
src/support    config, profiles, properties, credentials, browser launchers, world, hooks,
               shared helpers (articlePath, cookies, scenarioState)
src/data       test-data.properties
scripts        flakySummary.ts
tests/unit     Vitest unit tests
docs           locator-map.md
```
