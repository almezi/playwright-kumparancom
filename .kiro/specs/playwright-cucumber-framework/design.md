# Design Document

## Overview

The Framework is a Node.js project that runs Cucumber scenarios against kumparan.com with Playwright. Cucumber hooks create a browser context per scenario using the active Viewport_Profile. Step_Definitions delegate to Page_Objects. Test data comes from `.properties` files through the Properties_Loader.

Key decisions:

- **TypeScript with `@cucumber/cucumber`**, run through `ts-node` (`--require-module ts-node/register`). This is the standard Cucumber.js setup and needs no build step.
- **Profiles through environment variable, not Cucumber projects.** `PROFILE=desktop|mobile` selects the Viewport_Profile. Tags `@desktop` and `@mobile` restrict a scenario to one profile. A `Before` hook skips a scenario whose tag does not match.
- **Properties files instead of JSON.** The user asked for properties. A small custom parser (about 20 lines) avoids a dependency.
- **Stealth through real Chrome over CDP.** SeleniumBase CDP Mode is Python-only, so it can't be imported. Its core idea is to start a normal Chrome without automation flags and drive it over CDP. The Framework does the same: it spawns Chrome with `--remote-debugging-port` and attaches with `chromium.connectOverCDP`. This reduces detection but doesn't guarantee a bypass of every bot protection. `patchright` is a drop-in alternative that can be evaluated later.
- **Keep Cucumber on top of the Playwright library.** The test cases are written with Playwright (`playwright` library: browser, context, page, `expect`-style auto-waiting). Cucumber supplies the BDD layer, tags, retries, and parallel workers. The Cucumber hooks and World act as the fixture layer that `@playwright/test` would otherwise provide.
- **`data-qa-id` first, then a fallback chain.** `selectors.setTestIdAttribute('data-qa-id')` runs once per worker, so `page.getByTestId(id)` targets `data-qa-id`. Where an element has no `data-qa-id`, the Page_Object uses the Locator_Fallback_Chain. Where the attribute may exist on one profile only, `getByTestId(id).or(fallback)` matches either.
- **Isolation through a fresh context per scenario.** Every scenario gets a new browser and context, so cookies, storage, cache, and routes never leak. The Properties_Store is read-only.
- **No property-based tests.** The work is scaffolding, configuration, and browser integration. Unit tests for the Properties_Loader, config, and Flaky_Summary parser use example-based tests.

## Architecture

```mermaid
flowchart TD
  CLI[npm script] --> Runner[Cucumber_Runner]
  Runner --> Features[Feature_Files]
  Runner --> Hooks[hooks.ts]
  Hooks --> Config[Environment_Config]
  Hooks --> Launcher[browserLauncher]
  Launcher -->|STEALTH=false| PW[Playwright Chromium]
  Launcher -->|STEALTH=true| Chrome[Real Chrome over CDP]
  Features --> Steps[Step_Definitions]
  Steps --> Pages[Page_Objects]
  Steps --> Props[Properties_Loader]
  Props --> Store[Properties_Store]
  Hooks --> Report[Test_Report]
  Pages --> Locators[QA_Locator or Fallback_Locator]
  Report --> Flaky[flakySummary script]
  Flaky --> Summary[Flaky_Summary]
```

### Directory layout

```text
.
├── cucumber.js
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── README.md
├── docs/
│   └── locator-map.md
├── scripts/
│   └── flakySummary.ts
├── src/
│   ├── features/
│   │   ├── home.feature
│   │   ├── article.feature
│   │   ├── navigation.feature
│   │   ├── channels-sections.feature
│   │   ├── security.feature
│   │   ├── login.feature
│   │   ├── resilience.feature
│   │   └── seo-performance.feature
│   ├── steps/
│   │   ├── common.steps.ts
│   │   ├── home.steps.ts
│   │   ├── article.steps.ts
│   │   ├── navigation.steps.ts
│   │   ├── channels.steps.ts
│   │   ├── security.steps.ts
│   │   ├── login.steps.ts
│   │   ├── resilience.steps.ts
│   │   └── http.steps.ts
│   ├── pages/
│   │   ├── BasePage.ts
│   │   ├── HomePage.ts
│   │   ├── ArticlePage.ts
│   │   ├── ChannelPage.ts
│   │   ├── NavigationPage.ts
│   │   └── LoginPage.ts
│   ├── support/
│   │   ├── hooks.ts
│   │   ├── world.ts
│   │   ├── config.ts
│   │   ├── profiles.ts
│   │   ├── browserLauncher.ts
│   │   ├── stealthChrome.ts
│   │   ├── credentials.ts
│   │   ├── properties.ts
│   │   ├── articlePath.ts
│   │   ├── cookies.ts
│   │   └── scenarioState.ts
│   └── data/
│       └── test-data.properties
├── tests/unit/
│   ├── properties.test.ts
│   ├── profiles.test.ts
│   ├── config.test.ts
│   ├── credentials.test.ts
│   └── flakySummary.test.ts
└── reports/            (generated, git-ignored)
```

## Components and Interfaces

### config.ts (Req 7)

```ts
export interface EnvConfig {
  baseUrl: string;       // BASE_URL, default https://kumparan.com
  headless: boolean;     // HEADLESS, default true
  timeoutMs: number;     // TIMEOUT_MS, default 30000
  profile: ProfileName;  // PROFILE, default desktop
  stealth: boolean;      // STEALTH, default false
  chromePath?: string;   // CHROME_PATH, optional override
  retry: number;         // RETRY, default 1
  parallel: number;      // PARALLEL, default 2
  stepTimeoutMs: number; // STEP_TIMEOUT_MS, default 60000
}
export function loadConfig(env?: NodeJS.ProcessEnv): EnvConfig; // parses env, uncached
export function getConfig(): EnvConfig;                          // parses process.env once, then reuses it
```

`dotenv` loads `.env` before `loadConfig` runs. `timeoutMs`, `parallel` and `stepTimeoutMs` must be at least 1; `retry` may be 0. Runtime code and `cucumber.js` call `getConfig()`; unit tests call `loadConfig(env)`.

### profiles.ts (Req 3)

```ts
export type ProfileName = 'desktop' | 'mobile';
export interface ViewportProfile { name: ProfileName; contextOptions: BrowserContextOptions; }
export function getProfile(name: string): ViewportProfile; // throws listing valid names
```

`desktop` uses a 1366x768 viewport and a desktop Chrome user agent. `mobile` spreads `devices['iPhone 16']` (touch, mobile user agent, device scale factor).

### properties.ts (Req 4)

```ts
export class Properties {
  static load(path = 'src/data/test-data.properties'): Properties;
  get(key: string): string;      // env override, else file value, else throws
  getList(key: string): string[]; // comma-separated value, trimmed
  resolve(value: string): string; // returns the property value if value is a known key reference
}
```

Parsing: split each line on the first `=`, trim, skip blank and `#` lines. Env override name: `key.toUpperCase().replace(/\./g, '_')`. Missing key error: `Property "<key>" not found in <file>`.

Feature files pass keys in quotes, for example `When I search for "search.keyword"`. The step calls `props.get('search.keyword')`.

### browserLauncher.ts and stealthChrome.ts (Req 6)

```ts
export interface BrowserSession { context: BrowserContext; close(): Promise<void>; }
export function launchSession(cfg: EnvConfig, profile: ViewportProfile): Promise<BrowserSession>;
```

- Standard path: `chromium.launch({ headless })`, then `browser.newContext(profile.contextOptions)`.
- Stealth path (`stealthChrome.ts`):
  1. Find Chrome from `CHROME_PATH` or the default macOS, Linux, and Windows install paths. Throw if not found.
  2. Spawn Chrome with `--remote-debugging-port=<free port>`, `--user-data-dir=<temp dir>`, `--no-first-run`, `--no-default-browser-check`, and `--window-size` from the profile. It doesn't pass `--enable-automation`. Headless uses `--headless=new`.
  3. Poll `http://127.0.0.1:<port>/json/version` until ready, then `chromium.connectOverCDP`. Timeout throws an error with the cause.
  4. Create a new context with the profile options. Mobile emulation works through context options over CDP.
  5. `close()` closes the context, disconnects, kills the Chrome process, and removes the temp profile directory.

### world.ts and hooks.ts (Req 2, 3)

`CustomWorld` is the Scenario_Fixture. Cucumber creates a new World per scenario and per retry attempt. It holds `session`, `page`, `profile`, `config`, `props` (read-only), `lastResponse`, `loggedIn`, and a lazy `pages` accessor that builds Page_Objects for this scenario's page. Module-level variables in `hooks.ts` hold only the immutable config and profile.

- `BeforeAll`: load config and profile, call `selectors.setTestIdAttribute('data-qa-id')`, and call `setDefaultTimeout(config.stepTimeoutMs)` for Cucumber steps.
- `Before`:
  1. If the scenario has `@desktop` and the profile is `mobile` (or the reverse), return `'skipped'`.
  2. If the scenario has `@requires-account` and credentials are missing, print the reason and return `'skipped'`.
  3. Launch a new session, which gives a clean context with no cookies or storage. Open a page and set `TIMEOUT_MS` as the action and navigation timeout.
  4. Start `context.tracing` with screenshots and snapshots.
- `After` (always runs, in this order, each step in its own `try`):
  1. If `loggedIn` is true, log out through `LoginPage.logout()`.
  2. On failure, attach `page.screenshot()` as `image/png`, stop tracing to `reports/traces/<scenario>-<attempt>.zip`, and attach the trace path. On success, stop tracing without saving.
  3. Call `session.close()`, which closes the context and browser and, in Stealth_Mode, kills Chrome and removes the temp user data directory.
  4. Log cleanup errors without changing the scenario result.

Routes for TC-019 are registered with `this.session.context.route(...)`, so they end with the context.

### cucumber.js (Req 2.6)

```js
// Load the same typed config the tests use, so env parsing has one source of truth.
require('ts-node/register');
const { getConfig } = require('./src/support/config');
const { retry, parallel } = getConfig();

module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: ['src/support/**/*.ts', 'src/steps/**/*.ts'],
    paths: ['src/features/**/*.feature'],
    format: [
      'progress',
      'html:reports/cucumber.html',
      'json:reports/cucumber.json',
      'message:reports/messages.ndjson'
    ],
    tags: 'not @blocked',
    retry,
    parallel
  }
};
```

The `message` formatter keeps every attempt, which the Flaky_Summary needs. `publishQuiet` is removed because current Cucumber versions warn that it is deprecated.

### Page Objects (Req 5)

`BasePage` takes a `Page` and `ViewportProfile`. It exposes `profileName`, `goto(path)`, `title()`, and `waitForLoad()`. `goto` passes relative paths to Playwright, which resolves them against the context `baseURL` (set from `BASE_URL` by the browser launchers), so page objects do not read the environment. Article-URL detection is shared through `support/articlePath.ts`. `HomePage extends BasePage` adds `open()` and `getTitle()`. Locators live only in Page_Objects.

### Locator strategy (Req 12)

`BasePage` adds two helpers:

```ts
type QaId = string | { desktop: string; mobile: string };

// QA_Locator only. Picks the value for the active profile.
protected qa(id: QaId): Locator;

// QA_Locator combined with a Fallback_Locator; either may match.
protected qaOr(id: QaId, fallback: Locator): Locator; // this.qa(id).or(fallback)
```

Page_Objects choose locators in this order:

| Order | Kind | Example |
| --- | --- | --- |
| 1 | `data-qa-id` | `this.qa('header-login-button')` |
| 2 | ARIA role and accessible name | `page.getByRole('link', { name: /channel news/i })` |
| 3 | Label or placeholder | `page.getByPlaceholder(/email/i)` |
| 4 | Visible text | `page.getByText(props.get('notfound.text'))` |
| 5 | Stable attribute | `page.locator('a[href^="/topic/"]')`, `meta[property="og:title"]` |
| 6 | Scoped CSS | `page.locator('main').locator('a[href]')` |

Rules:

- Every Fallback_Locator carries a comment such as `// no data-qa-id on desktop or mobile (Locator_Map)`.
- No XPath and no generated class names (for example `.sc-1a2b3c`).
- Where `data-qa-id` exists on one profile only, use `qaOr`.
- Elements that are not visual (meta tags, canonical link, cookies, HTTP responses) use stable attributes or APIs and are listed in the Locator_Map as "not applicable".

`docs/locator-map.md` is produced by a one-off survey that loads each page under both profiles and lists every `data-qa-id`. It has one row per element used by a scenario, with these columns: page, element, desktop `data-qa-id`, mobile `data-qa-id`, and the Fallback_Locator used.

## Execution Strategy (Req 13, 14)

| Concern | Strategy |
| --- | --- |
| Isolation | One browser and one context per scenario attempt. A new World per scenario. Read-only Properties_Store. Login happens inside the scenario's context and is logged out in `After`. |
| Parallel execution | `PARALLEL` (default 2) maps to Cucumber `parallel`. Each Parallel_Worker is a separate Node process with its own browser. Scenarios share no state, so any order works. The default stays low to avoid rate limiting by kumparan.com. Stealth_Mode picks a free port and a temp user data directory per Chrome, so workers do not collide. |
| Data cleanup | `After` logs out if needed, saves or discards the trace, and closes the session. Stealth_Mode removes the temp directory. Cleanup errors are logged and never mask the result. Nothing is written to the site except a login session. |
| Timeouts | `TIMEOUT_MS` (default 30000) for Playwright actions, navigation, and assertions. `STEP_TIMEOUT_MS` (default 60000) for each Cucumber step, set once with `setDefaultTimeout` in `hooks.ts`. Waits use auto-waiting assertions or `expect.poll`, never fixed sleeps. TC-027 polls the link count after each scroll. |
| Retries | `RETRY` (default 1) maps to Cucumber `retry`. Each retry runs in a new World and a new browser. CI can raise `RETRY` without code changes. |
| Flaky tests | TC-003, TC-021, and TC-027 carry `@flaky`. On failure, the screenshot and Playwright trace are attached. After the run, `npm run flaky` reads `reports/messages.ndjson` and prints the Flaky_Summary: each scenario that failed and then passed, with its `@TC-xxx` tag and attempt count. A flaky pass is reported, not hidden. A test that stays flaky is fixed or moved to `@blocked` with a reason. |

### flakySummary.ts (Req 14.10)

```ts
export interface FlakyEntry { name: string; tcId?: string; attempts: number; }
export function findFlaky(messages: Envelope[]): FlakyEntry[]; // pure, unit tested
```

The function groups `testCaseStarted` envelopes by pickle id and takes the result of the last attempt. A scenario is flaky when more than one attempt exists and the last attempt passed. The CLI wrapper reads the ndjson file, prints a table, and writes `reports/flaky.json`.

### npm scripts (Req 1.3)

| Script | Command |
| --- | --- |
| `test` | `cucumber-js` |
| `test:desktop` | `PROFILE=desktop cucumber-js` |
| `test:mobile` | `PROFILE=mobile cucumber-js` |
| `test:stealth` | `STEALTH=true cucumber-js` |
| `test:tag` | `cucumber-js --tags` |
| `flaky` | `ts-node scripts/flakySummary.ts` |
| `unit` | `vitest run` |

Cross-platform environment variables use `cross-env`.

### Scenario design (Req 8, 9, 10, 11)

Each scenario carries `@TC-xxx`, a Priority_Tag, `@smoke` for P0, and `@flaky` for TC-003, TC-021, and TC-027. Both views run through the `PROFILE` variable. Scenarios that need a specific view or an explicit user agent (TC-009) create their own contexts.

```gherkin
Feature: Home page

  @TC-001 @P0 @smoke
  Scenario: Home page loads
    When I open the path "home.path"
    Then the response status should be 200
    And the page title should contain "home.title.contains"
    And the page host should equal the expected host for the current profile

  @TC-010 @P1
  Scenario Outline: Channel pages load
    When I open the channel "<channel>"
    Then the response status should be 200
    And the page should have more than "channel.min.links" links
    Examples:
      | channel |
      | news    |
```

Scenario outline example tables carry the values from the Test_Case_Sheet (channels, sections, guest-protected paths). Where a value must come from the Properties_Store, the step takes a property key and iterates `getList(key)` instead.

#### Test case to feature mapping

| Feature file | Test cases | Technique |
| --- | --- | --- |
| `home.feature` | TC-001, TC-002, TC-027, TC-029 | Page object, scroll, `evaluate` for overflow |
| `article.feature` | TC-003, TC-013, TC-017, TC-024 | Runtime link discovery, meta tag read |
| `navigation.feature` | TC-009, TC-012, TC-028 | Context with explicit user agent, `goBack`, `goForward` |
| `channels-sections.feature` | TC-010, TC-011, TC-016 | Scenario outline over `getList` values |
| `security.feature` | TC-004, TC-005, TC-006, TC-023 | Dialog listener, cookie jar, redirect checks |
| `login.feature` | TC-008, TC-020, TC-021, TC-022, TC-036 | LoginPage, `@requires-account` for TC-008 |
| `resilience.feature` | TC-018, TC-019, TC-035, TC-026 | `context.route` abort, `@blocked` for TC-026 |
| `seo-performance.feature` | TC-030, TC-031, TC-032 | `APIRequestContext` with `maxRedirects: 0`, Navigation Timing |

Manual cases TC-007, TC-014, TC-015, TC-033, TC-034 have no scenarios.

### Credentials and tags (Req 10)

`credentials.ts` exports `getCredentials()`, which reads `KQ_EMAIL` and `KQ_PASSWORD` and returns `undefined` if either is missing. A `Before` hook for `@requires-account` returns `'skipped'` when credentials are missing. The default Cucumber `tags` expression is `not @blocked`. Steps never log the password, and the report attachment helper redacts both values.

### Resolving viewport and host (Req 9.3, 9.9, 9.25)

The expected host comes from the `test-data.properties` keys `home.host.desktop` and `home.host.mobile`, selected by `profile.name`. TC-009 uses `browser.newContext({ userAgent })` with `desktop.user.agent` and `mobile.user.agent` keys, and runs only once, so it carries no profile tag. TC-029 uses the profile viewport: 1366x768 for `desktop` and the iPhone 16 descriptor for `mobile`.

## Data Models

All input and expected output values live in one file, `src/data/test-data.properties`. Comment headers separate the input section from the expected output section. Keys are unique across the file.

```properties
# ===== INPUT VALUES =====
base.url=https://kumparan.com
home.path=/
login.path=/login
nav.targets=breakingnews,feed,video-story,kumparan-plus,channel/news
channels=news,bisnis,entertainment,tekno,otomotif,mom,bola-sports,woman,bolanita
sections=/breakingnews,/kumparan-plus,/feed,/video-story,/audio-story,/opini-cerita
guest.protected.paths=/settings,/user/settings,/bookmark,/dashboard
guest.redirect.path=/notifications
notfound.path=/halaman-tidak-ada-xyz
search.path=/search?q=jokowi
xss.query=/?q=<script>alert(1)</script>
xss.img.payload="><img src=x onerror=alert(1)>
article.nonexistent.path=/slug-artikel-tidak-ada-28jhK0qfR5q
paywall.article.url=https://kumparan.com/bayu-kp-1686230568759975741/beragam-alasan-untuk-tak-bersepeda-lagi-28jhK0qfR5q
login.invalid.email=not-an-email
login.short.password=1
login.password.7=abcdefg
login.password.8=abcdefgh
login.valid.email.format=user@example.com
long.path.length=2000
long.email.length=5000
desktop.user.agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36
mobile.user.agent=Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1
http.url=http://kumparan.com/
robots.path=/robots.txt
sitemap.path=/sitemap.xml

# ===== EXPECTED OUTPUT VALUES =====
home.title.contains=kumparan
home.host.desktop=kumparan.com
home.host.mobile=m.kumparan.com
channel.min.links=10
notfound.text=Maaf, halaman tidak ditemukan
login.error.email=Format email salah
login.error.password=Minimal 8 karakter
login.redirect.path=/login
channel.news.path=/channel/news
status.ok=200
status.notfound=404
status.max.exclusive=500
dcl.max.ms=5000
logged.out.button=Masuk
paywall.text.absent=true
```

The user agent strings above are sample values. The implementation uses the Playwright `iPhone 16` descriptor user agent for the mobile key. Credentials are not in this file; they come from `KQ_EMAIL` and `KQ_PASSWORD`.

## Error Handling

| Condition | Behavior |
| --- | --- |
| Unknown `PROFILE` | `getProfile` throws `Unknown profile "x". Valid: desktop, mobile`. |
| Missing property key | Loader throws with key and file name. |
| Chrome not found | Stealth launcher throws with the paths checked. |
| CDP connect timeout | Launcher kills the spawned Chrome and throws with the last error. |
| Scenario failure | `After` hook attaches a screenshot, then closes the session. |
| Close failure | Errors during cleanup are logged and don't mask the test result. |
| Logout failure in `After` | Logged; the context is closed anyway, which ends the session locally. |
| Trace save failure | Logged; the screenshot attachment still happens. |
| `data-qa-id` missing on a profile | `qaOr` falls back; the Locator_Map records it. |
| Missing or unreadable `messages.ndjson` | `npm run flaky` prints that no run data was found and exits 0. |
| Invalid `TIMEOUT_MS`, `PARALLEL` or `STEP_TIMEOUT_MS` (including 0) | `loadConfig` falls back to the default. |

## Correctness Properties

None. Property-based testing does not fit this feature. The behavior is configuration, a fixed-format file parser, browser integration, and end-to-end checks against a live site, so example-based unit tests and Cucumber scenarios are used instead.

## Testing Strategy

Property-based testing is not used. The behavior is configuration, file parsing with a few fixed formats, and browser integration.

- **Unit tests (Vitest, example-based):**
  - `properties.test.ts`: comments and blank lines ignored, value with `=` inside, env override, missing key error (Req 4.2 to 4.5).
  - `profiles.test.ts`: both profiles resolve, mobile has touch, unknown name throws (Req 3.1 to 3.5).
  - `config.test.ts`: defaults and overrides (Req 3.4, 7.1, 7.2).
  - `credentials.test.ts`: returns credentials when both variables are set and `undefined` otherwise; redaction hides both values (Req 10.1, 10.4, 10.5).
  - `config.test.ts` also covers `PARALLEL` and `STEP_TIMEOUT_MS` defaults and fallbacks (Req 14.1, 14.5).
  - `flakySummary.test.ts`: pass on first attempt is not flaky, fail then pass is flaky with 2 attempts, fail on all attempts is not flaky, the `@TC-xxx` tag is extracted (Req 14.10).
- **Integration/smoke:** run the full suite under `desktop` and `mobile`, with `PARALLEL=2`, and TC-001 under `STEALTH=true`, then confirm the reports exist (Req 2.6, 6, 8, 9, 14.3).
- **Isolation check:** run the suite twice with different `PARALLEL` values and confirm the same results (Req 13).
- **Locator check:** a grep in the final review confirms no XPath and no generated class names in `src/pages`, and every non-`data-qa-id` locator has a fallback comment (Req 12.4, 12.7).
- **Flakiness:** TC-003, TC-021, and TC-027 were flaky on the first manual run. They carry `@flaky`, use auto-waiting or polling assertions, and are reported in the Flaky_Summary when they pass on retry.
- **Manual check:** inspect `package.json`, `.env.example`, `.gitignore`, and the README for Req 1 and 7.3 to 7.4.

## Requirement Coverage

| Requirement | Covered by |
| --- | --- |
| 1 | Directory layout, npm scripts, README |
| 2 | cucumber.js, hooks.ts |
| 3 | profiles.ts, hooks.ts, BasePage |
| 4 | properties.ts, data files, step parameter resolution |
| 5 | BasePage, HomePage, step rules |
| 6 | browserLauncher.ts, stealthChrome.ts, README note |
| 7 | config.ts, .env.example, .gitignore |
| 8 | home.feature, home.steps.ts |
| 9 | Feature files and mapping table in Scenario design |
| 10 | credentials.ts, `@requires-account` and `@blocked` handling |
| 11 | README manual case list, duplicate ID mapping |
| 12 | Locator strategy, `BasePage.qa` and `qaOr`, `docs/locator-map.md` |
| 13 | world.ts and hooks.ts Scenario_Fixture, Execution Strategy table |
| 14 | config.ts, cucumber.js, flakySummary.ts, `@flaky` tags, README strategy section |
