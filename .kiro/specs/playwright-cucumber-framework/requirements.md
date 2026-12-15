# Requirements Document

## Introduction

This feature creates a test automation project for kumparan.com. It uses Playwright with TypeScript and Cucumber BDD. It automates the desktop and mobile site test cases from the Test_Case_Sheet (Task A). The same scenarios run in a desktop web view and a mobile web view. Test input and expected output values are stored in a properties file instead of being hard-coded in steps. Each scenario runs in an isolated fixture. Page_Objects locate elements by the `data-qa-id` attribute first, and use a documented fallback when the attribute does not exist. The project documents and implements a strategy for parallel execution, data cleanup, timeouts, retries, and flaky tests. An optional stealth mode reduces automation detection.

## Glossary

- **Framework**: The Playwright and Cucumber TypeScript test project in this workspace.
- **Cucumber_Runner**: The `@cucumber/cucumber` command that loads feature files and runs scenarios.
- **Feature_File**: A Gherkin `.feature` file that describes scenarios in BDD style.
- **Step_Definition**: A TypeScript function bound to a Gherkin step.
- **Page_Object**: A TypeScript class that wraps the locators and actions of one page.
- **Viewport_Profile**: A named browser configuration. The profiles are `desktop` and `mobile`.
- **Properties_Store**: The single `.properties` file that holds all test input and expected output values.
- **Properties_Loader**: The module that reads the Properties_Store and returns values by key.
- **Stealth_Mode**: An optional launch mode that attaches Playwright to a real Chrome instance over CDP and applies anti-detection settings.
- **Test_Report**: The HTML and JSON output produced after a run.
- **Environment_Config**: Settings such as base URL, headless flag, and timeouts, read from environment variables with defaults.
- **Test_Case_Sheet**: The Kumparan Test Cases spreadsheet supplied by the user, with test case IDs TC-001 to TC-034 plus two P2 cases.
- **Automated_Test_Case**: A test case from the Test_Case_Sheet that has a Cucumber scenario tagged with its ID. Test cases with status Pass are automated.
- **Manual_Test_Case**: A test case from the Test_Case_Sheet with status Skipped. These are listed in the README and are not automated.
- **Account_Credentials**: The email and password read from the environment variables `KQ_EMAIL` and `KQ_PASSWORD`.
- **Priority_Tag**: A Cucumber tag `@P0`, `@P1`, or `@P2` that matches the test case priority.
- **QA_Locator**: A locator built from the `data-qa-id` attribute of an element.
- **Fallback_Locator**: A locator used when an element has no `data-qa-id`, chosen from the Locator_Fallback_Chain.
- **Locator_Fallback_Chain**: The ordered list of locator kinds used when `data-qa-id` is missing: ARIA role with accessible name, label or placeholder, visible text, stable attribute (such as `href`, `name`, `type`, or meta `property`), and scoped CSS.
- **Locator_Map**: A document that lists each element used by the scenarios with its `data-qa-id` value or its Fallback_Locator for each Viewport_Profile.
- **Scenario_Fixture**: The per-scenario setup and teardown in the Cucumber hooks and World that gives each scenario its own browser context, page, Page_Objects, and state.
- **Parallel_Worker**: A Cucumber worker process that runs scenarios in parallel with other workers.
- **Flaky_Scenario**: A scenario that failed on an attempt and passed on a retry in the same run.
- **Flaky_Tag**: The Cucumber tag `@flaky` that marks test cases known to be unstable.
- **Flaky_Summary**: The list of Flaky_Scenarios produced after a run.

## Requirements

### Requirement 1: Project skeleton

**User Story:** As a QA engineer, I want a ready project structure, so that I can start adding scenarios immediately.

#### Acceptance Criteria

1. THE Framework SHALL provide separate directories for Feature_Files, Step_Definitions, Page_Objects, support code, and the Properties_Store.
2. THE Framework SHALL declare Playwright, `@cucumber/cucumber`, and TypeScript as dependencies in `package.json`.
3. THE Framework SHALL provide npm scripts to run all scenarios, run the desktop profile, run the mobile profile, and run by tag.
4. THE Framework SHALL provide a `tsconfig.json` that compiles Step_Definitions and support code.
5. THE Framework SHALL provide a README that explains setup and run commands.

### Requirement 2: Cucumber BDD execution

**User Story:** As a QA engineer, I want scenarios written in Gherkin, so that non-developers can read the tests.

#### Acceptance Criteria

1. WHEN the Cucumber_Runner starts, THE Framework SHALL load all Feature_Files and Step_Definitions from their configured directories.
2. WHEN a scenario starts, THE Framework SHALL create a new browser context and page for that scenario.
3. WHEN a scenario ends, THE Framework SHALL close the browser context of that scenario.
4. IF a scenario fails, THEN THE Framework SHALL attach a screenshot to the Test_Report.
5. THE Framework SHALL support Cucumber tags to select scenarios, including `@desktop`, `@mobile`, and `@smoke`.
6. THE Framework SHALL generate a Test_Report in HTML and JSON formats after each run.

### Requirement 3: Desktop and mobile views

**User Story:** As a QA engineer, I want to run the same scenarios in desktop and mobile web views, so that I can verify both layouts.

#### Acceptance Criteria

1. THE Framework SHALL define a `desktop` Viewport_Profile with a desktop viewport size and desktop user agent.
2. THE Framework SHALL define a `mobile` Viewport_Profile that uses a Playwright mobile device descriptor with touch enabled.
3. WHEN the `PROFILE` environment variable is set to `desktop` or `mobile`, THE Framework SHALL run scenarios with that Viewport_Profile.
4. WHERE the `PROFILE` environment variable is not set, THE Framework SHALL use the `desktop` Viewport_Profile.
5. IF the `PROFILE` environment variable holds an unknown value, THEN THE Framework SHALL stop with an error that lists the valid profiles.
6. WHERE a scenario is tagged `@desktop` or `@mobile`, THE Framework SHALL run that scenario only with the matching Viewport_Profile.
7. THE Framework SHALL provide a Page_Object base class that exposes the active Viewport_Profile name to subclasses.

### Requirement 4: Properties for input and output values

**User Story:** As a QA engineer, I want input and expected output values in properties files, so that I can change test data without editing code.

#### Acceptance Criteria

1. THE Properties_Store SHALL be a single properties file that holds both input values and expected output values, with comment headers that separate the two sections.
2. THE Properties_Loader SHALL read `key=value` lines and ignore blank lines and lines that start with `#`.
3. WHEN a step requests a key, THE Properties_Loader SHALL return the value for that key.
4. IF a requested key does not exist, THEN THE Properties_Loader SHALL throw an error that names the missing key and the file.
5. WHERE an environment variable named after a key in upper case with dots replaced by underscores is set, THE Properties_Loader SHALL return the environment variable value instead of the file value.
6. THE Framework SHALL let Feature_Files reference property keys in step parameters, and THE Step_Definitions SHALL resolve those keys through the Properties_Loader.
7. THE Properties_Store SHALL provide a key for every test input and expected output value used by the Automated_Test_Cases, including URLs, paths, channel names, section paths, navigation targets, credentials-related names, payloads, thresholds, and expected messages.
8. THE Properties_Loader SHALL return a comma-separated value as a list of trimmed strings when a step requests a list.
9. THE Properties_Store SHALL keep desktop and mobile expected values under separate keys where they differ, such as the expected host.

### Requirement 5: Page Object model

**User Story:** As a QA engineer, I want page logic separated from steps, so that locator changes touch one place.

#### Acceptance Criteria

1. THE Framework SHALL provide a base Page_Object class that holds the Playwright page and common actions.
2. THE Framework SHALL provide a sample home Page_Object for kumparan.com.
3. THE Step_Definitions SHALL call Page_Object methods and SHALL NOT contain raw locators.

### Requirement 6: Stealth mode

**User Story:** As a QA engineer, I want an optional stealth mode, so that tests are less likely to be blocked by bot detection.

#### Acceptance Criteria

1. THE Framework SHALL document that SeleniumBase CDP Mode is a Python tool and is not imported by this TypeScript project.
2. WHERE the `STEALTH` environment variable is set to `true`, THE Framework SHALL start Stealth_Mode.
3. WHERE Stealth_Mode is enabled, THE Framework SHALL launch a locally installed Chrome with a remote debugging port and attach Playwright with `chromium.connectOverCDP`.
4. WHERE Stealth_Mode is enabled, THE Framework SHALL launch Chrome without the automation flags that Playwright adds by default.
5. WHERE Stealth_Mode is enabled, THE Framework SHALL apply the selected Viewport_Profile to the attached context.
6. IF Chrome cannot be found or the CDP connection fails, THEN THE Framework SHALL stop with an error that states the cause.
7. WHEN a scenario run ends, THE Framework SHALL terminate the Chrome process that Stealth_Mode started.
8. WHERE the `STEALTH` environment variable is not set to `true`, THE Framework SHALL launch the standard Playwright Chromium browser.

### Requirement 7: Configuration

**User Story:** As a QA engineer, I want run settings in one place, so that I can change them per environment.

#### Acceptance Criteria

1. THE Framework SHALL read Environment_Config from environment variables with documented defaults.
2. THE Framework SHALL support a `HEADLESS` setting, a default timeout setting, a `BASE_URL` setting, and a `RETRY` setting for the number of retries of a failed scenario with a default of 1.
3. THE Framework SHALL provide an `.env.example` file that lists all supported settings.
4. THE Framework SHALL exclude `node_modules`, report output, and `.env` from version control through `.gitignore`.

### Requirement 8: Sample scenario

**User Story:** As a QA engineer, I want one working sample scenario, so that I can copy the pattern.

#### Acceptance Criteria

1. THE Framework SHALL provide TC-001 (Home page loads) as the first working scenario, and it SHALL read its URL, title fragment, and expected hosts from the Properties_Store.
2. THE Framework SHALL run TC-001 under both the `desktop` and `mobile` Viewport_Profiles.

### Requirement 9: Automated test cases from the Test_Case_Sheet

**User Story:** As a QA engineer, I want the Pass test cases automated as Cucumber scenarios, so that the regression suite runs without manual work.

#### Acceptance Criteria

1. THE Framework SHALL tag each Automated_Test_Case scenario with its test case ID, such as `@TC-001`, and its Priority_Tag.
2. THE Framework SHALL group Automated_Test_Cases into these Feature_Files: home, article, navigation, channels and sections, security, login, resilience, and seo and performance.
3. THE Framework SHALL provide a scenario for TC-001 that verifies HTTP 200, a title containing "kumparan", and the host `kumparan.com` for desktop or `m.kumparan.com` for mobile.
4. THE Framework SHALL provide a scenario for TC-002 that verifies navigation links exist for the targets `breakingnews`, `feed`, `video-story`, `kumparan-plus`, and `channel/news`, and that article links are present.
5. THE Framework SHALL provide a scenario for TC-003 that opens the first article link from the home page and verifies HTTP 200, non-empty `og:title` and `og:image`, and a canonical URL that contains the article path.
6. THE Framework SHALL provide a scenario for TC-004 that opens `/?q=<script>alert(1)</script>` and a URL with `"><img src=x onerror=alert(1)>`, and verifies that no dialog fires and no raw script appears in the HTML.
7. THE Framework SHALL provide a scenario for TC-005 that opens `/notifications` as a guest and verifies a redirect to `/login`.
8. THE Framework SHALL provide a scenario for TC-006 that opens the home page in a clean context and verifies that no auth or session-token cookie is set.
9. THE Framework SHALL provide a scenario for TC-009 that opens kumparan.com with the Chrome desktop user agent and the iPhone 16 user agent, and verifies that the mobile user agent lands on `m.kumparan.com` and the desktop user agent stays on `kumparan.com`.
10. THE Framework SHALL provide a scenario outline for TC-010 that opens each channel in `news`, `bisnis`, `entertainment`, `tekno`, `otomotif`, `mom`, `bola-sports`, `woman`, and `bolanita`, and verifies HTTP 200, a non-empty title, and more than 10 links.
11. THE Framework SHALL provide a scenario outline for TC-011 that opens each path in `/breakingnews`, `/kumparan-plus`, `/feed`, `/video-story`, `/audio-story`, and `/opini-cerita`, and verifies HTTP 200 and a non-empty title.
12. THE Framework SHALL provide a scenario for TC-012 that clicks the "Channel News" link on the home page and verifies the URL becomes `/channel/news`.
13. THE Framework SHALL provide a scenario for TC-013 that opens the first `/topic/*` link from the home page and verifies HTTP 200.
14. THE Framework SHALL provide a scenario for TC-016 that opens `/halaman-tidak-ada-xyz` and verifies HTTP 404 and the text "Maaf, halaman tidak ditemukan".
15. THE Framework SHALL provide a scenario for TC-017 that opens an article URL with a well-formed but nonexistent id and verifies an HTTP status below 500.
16. THE Framework SHALL provide a scenario for TC-018 that opens `/search?q=jokowi` and verifies an HTTP status below 500.
17. THE Framework SHALL provide a scenario for TC-019 that aborts all XHR and fetch requests, opens `/channel/news`, and verifies the page still renders visible text.
18. THE Framework SHALL provide a scenario for TC-020 that enters the email `not-an-email` and the password `1` on `/login`, submits, and verifies the messages "Format email salah" and "Minimal 8 karakter" and that the URL stays on `/login`.
19. THE Framework SHALL provide a scenario for TC-021 that submits `/login` with empty fields and verifies the URL stays on `/login` and no session is created.
20. THE Framework SHALL provide a scenario for TC-022 that verifies a valid email with a 7-character password is rejected with a message and a valid email with an 8-character password passes client validation.
21. THE Framework SHALL provide a scenario outline for TC-023 that opens `/settings`, `/user/settings`, `/bookmark`, and `/dashboard` as a guest and verifies a redirect to login or HTTP 401, 403, or 404.
22. THE Framework SHALL provide a scenario for TC-024 that opens a public article as a guest and verifies no redirect to login.
23. THE Framework SHALL provide a scenario for TC-027 that scrolls the home page repeatedly and verifies the link count increases.
24. THE Framework SHALL provide a scenario for TC-028 that opens `/`, then `/breakingnews`, then goes back and forward, and verifies the URL at each step.
25. THE Framework SHALL provide a scenario for TC-029 that verifies `scrollWidth` does not exceed `clientWidth` on the home page for the 1366x768 desktop viewport and the iPhone 16 viewport.
26. THE Framework SHALL provide a scenario for TC-030 that requests `/robots.txt` and `/sitemap.xml`, and verifies HTTP 200 and that robots.txt references the sitemap.
27. THE Framework SHALL provide a scenario for TC-031 that requests `http://kumparan.com/` without following redirects and verifies a 3xx response with an `https` location.
28. THE Framework SHALL provide a scenario for TC-032 that measures DOMContentLoaded on the home page and verifies it is under 5 seconds.
29. THE Framework SHALL provide a scenario for the P2 case "Very long URL path (2,000 chars)" that requests a 2,000-character path and verifies an HTTP status below 500.
30. THE Framework SHALL provide a scenario for the P2 case "Login accepts 5,000-char email without crash" that enters a 5,000-character email on `/login`, submits, and verifies the page does not crash.

### Requirement 10: Account-based test cases

**User Story:** As a QA engineer, I want login-dependent tests to use credentials from the environment, so that no secrets are stored in the repository.

#### Acceptance Criteria

1. THE Framework SHALL read Account_Credentials from the environment variables `KQ_EMAIL` and `KQ_PASSWORD` and SHALL NOT store them in the Properties_Store or in any committed file.
2. THE Framework SHALL provide a scenario for TC-008 that logs in with Account_Credentials, logs out, presses Back, and verifies the "Masuk" button is shown and the session has ended.
3. THE Framework SHALL provide a scenario for TC-026 that logs in with a free account, opens the kumparanPLUS article URL from the Properties_Store, and verifies the paywall is shown and the full text is not in the HTML.
4. WHERE Account_Credentials are not set, THE Framework SHALL skip scenarios tagged `@requires-account` and print the reason.
5. THE Framework SHALL mask Account_Credentials in logs and in the Test_Report.
6. THE Framework SHALL tag TC-026 with `@blocked` because no test accounts were available when the Test_Case_Sheet was written, and SHALL exclude `@blocked` scenarios from the default run.

### Requirement 11: Manual test cases

**User Story:** As a QA engineer, I want manual cases listed but not automated, so that the suite stays reliable.

#### Acceptance Criteria

1. THE Framework SHALL list the Manual_Test_Cases TC-007, TC-014, TC-015, TC-033, and TC-034 in the README with their reason for being manual.
2. THE Framework SHALL NOT provide Cucumber scenarios for Manual_Test_Cases in the default run.
3. WHEN the Test_Case_Sheet contains a duplicate test case ID, THE Framework SHALL use the IDs `TC-035` for the P2 very long URL path case and `TC-036` for the P2 long email case in scenario tags, and SHALL record the original IDs in the README.

### Requirement 12: Locator strategy with data-qa-id

**User Story:** As a QA engineer, I want locators based on `data-qa-id` with a clear fallback, so that tests survive layout and styling changes.

#### Acceptance Criteria

1. THE Framework SHALL configure the Playwright test id attribute as `data-qa-id` before any scenario runs.
2. WHERE an element used by a scenario has a `data-qa-id` attribute, THE Page_Object SHALL locate that element with a QA_Locator.
3. IF an element used by a scenario has no `data-qa-id` attribute, THEN THE Page_Object SHALL locate that element with the first applicable entry of the Locator_Fallback_Chain.
4. THE Page_Object SHALL place a comment next to each Fallback_Locator that states the `data-qa-id` was not found.
5. WHERE a QA_Locator is expected but may be missing on one Viewport_Profile, THE Page_Object SHALL combine the QA_Locator and a Fallback_Locator so that either one matches.
6. WHERE the desktop and mobile layouts use different `data-qa-id` values for the same element, THE Page_Object SHALL select the value for the active Viewport_Profile.
7. THE Page_Object SHALL NOT use XPath or CSS selectors that depend on generated class names.
8. THE Framework SHALL provide a Locator_Map for the home, channel, article, login, and not-found pages under both Viewport_Profiles.

### Requirement 13: Fixtures for data and state isolation

**User Story:** As a QA engineer, I want each scenario to start from a clean state, so that scenarios do not affect each other and can run in any order.

#### Acceptance Criteria

1. WHEN a scenario starts, THE Scenario_Fixture SHALL create a new browser context with no cookies, no local storage, and no session storage.
2. THE Scenario_Fixture SHALL give each scenario its own World instance that holds the page, the Page_Objects, and the last response.
3. THE Framework SHALL NOT share mutable state between scenarios through module-level variables.
4. THE Properties_Store SHALL be read-only during a run.
5. WHERE a scenario needs a logged-in state, THE Scenario_Fixture SHALL log in inside that scenario's own browser context.
6. WHEN a scenario that logged in ends, THE Scenario_Fixture SHALL log out before closing the browser context.
7. WHERE a scenario intercepts network requests, THE Scenario_Fixture SHALL register the route on that scenario's browser context only.
8. WHERE Stealth_Mode is enabled, THE Scenario_Fixture SHALL start each Chrome process with its own debugging port and its own temporary user data directory.
9. WHEN a scenario ends, THE Scenario_Fixture SHALL close the browser context, close the browser, and remove any temporary directory it created, whether the scenario passed or failed.

### Requirement 14: Execution strategy

**User Story:** As a QA engineer, I want a defined strategy for parallel runs, cleanup, timeouts, retries, and flaky tests, so that the suite is fast and its results can be trusted.

#### Acceptance Criteria

1. THE Framework SHALL read a `PARALLEL` setting for the number of Parallel_Workers, with a default of 2, and pass it to the Cucumber `parallel` option.
2. THE Framework SHALL run scenarios with Parallel_Workers through the default Cucumber profile, controlled by `PARALLEL`.
3. WHILE scenarios run in parallel, THE Framework SHALL launch a separate browser in each Parallel_Worker.
4. THE Framework SHALL apply `TIMEOUT_MS` as the default timeout for Playwright actions, navigation, and assertions.
5. THE Framework SHALL read a `STEP_TIMEOUT_MS` setting, with a default of 60000, and apply it as the Cucumber step timeout.
6. THE Step_Definitions SHALL wait with Playwright auto-waiting assertions or polling assertions and SHALL NOT use fixed sleeps.
7. WHEN a scenario fails and retries remain, THE Framework SHALL retry it up to the `RETRY` count in a new Scenario_Fixture.
8. THE Framework SHALL tag TC-003, TC-021, and TC-027 with the Flaky_Tag.
9. IF a scenario fails, THEN THE Framework SHALL attach a Playwright trace to the Test_Report in addition to the screenshot.
10. WHEN a run ends, THE Framework SHALL produce a Flaky_Summary that lists each Flaky_Scenario with its test case ID and number of attempts.
11. THE README SHALL explain the strategy for parallel execution, data cleanup, timeouts, retries, and flaky tests.
