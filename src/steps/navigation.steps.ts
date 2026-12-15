import { After, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';
import { NavigationPage } from '../pages/NavigationPage';
import type { CustomWorld } from '../support/world';

const STEP_TIMEOUT_MS = 60_000;

// TC-009 builds its own contexts with an explicit user agent on the session's browser.
// State is kept in a WeakMap so the shared world class is not modified. Each context is
// closed by the matching Then step, by the next When step, or by the After hook below,
// so no context outlives its scenario.
interface UaState {
  context: BrowserContext;
  page: Page;
  status?: number;
}
const uaStates = new WeakMap<CustomWorld, UaState>();

async function closeUaContext(world: CustomWorld): Promise<void> {
  const state = uaStates.get(world);
  uaStates.delete(world);
  if (state) await state.context.close().catch(() => undefined);
}

function nav(world: CustomWorld): NavigationPage {
  return new NavigationPage(world.page, world.profile);
}

When(
  'a fresh browser context with the user agent {string} opens the home path {string}',
  { timeout: STEP_TIMEOUT_MS },
  async function (this: CustomWorld, uaKey: string, pathKey: string) {
    await closeUaContext(this);
    const browser = this.session.context.browser();
    assert.ok(browser, 'The session has no browser to create user-agent contexts from');
    const userAgent = this.props.get(uaKey);
    const isMobileUa = /mobile/i.test(userAgent);
    const context = await browser.newContext({
      userAgent,
      viewport: isMobileUa ? { width: 393, height: 852 } : { width: 1366, height: 768 },
      isMobile: isMobileUa,
      hasTouch: isMobileUa,
    });
    try {
      const page = await context.newPage();
      page.setDefaultNavigationTimeout(this.config.timeoutMs);
      const url = new URL(this.props.get(pathKey), this.config.baseUrl).toString();
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
      uaStates.set(this, { context, page, status: response?.status() });
    } catch (err) {
      await context.close().catch(() => undefined);
      throw err;
    }
  },
);

Then(
  'that context should end on the host {string}',
  { timeout: STEP_TIMEOUT_MS },
  async function (this: CustomWorld, hostKey: string) {
    const state = uaStates.get(this);
    assert.ok(state, 'No user-agent context has opened a page yet');
    const expectedHost = this.props.get(hostKey);
    try {
      // Auto-wait for any remaining redirect to settle on the expected host.
      await state.page
        .waitForURL((u) => u.host === expectedHost, { timeout: 10_000, waitUntil: 'commit' })
        .catch(() => undefined);
      const actual = new URL(state.page.url()).host;
      assert.equal(actual, expectedHost, `Ended on ${state.page.url()} with status ${state.status}`);
    } finally {
      await closeUaContext(this);
    }
  },
);

After(async function (this: CustomWorld) {
  await closeUaContext(this);
});

When(
  'I click the home page link to {string}',
  { timeout: STEP_TIMEOUT_MS },
  async function (this: CustomWorld, hrefKey: string) {
    await nav(this).clickLinkEndingWith(this.props.get(hrefKey));
  },
);

When(
  'I navigate to {string} in the same tab',
  { timeout: STEP_TIMEOUT_MS },
  async function (this: CustomWorld, pathKey: string) {
    this.lastResponse = await nav(this).open(this.props.get(pathKey));
  },
);

When('I go back in browser history', { timeout: STEP_TIMEOUT_MS }, async function (this: CustomWorld) {
  await nav(this).back();
});

When('I go forward in browser history', { timeout: STEP_TIMEOUT_MS }, async function (this: CustomWorld) {
  await nav(this).forward();
});

Then(
  'the browser location path should equal {string}',
  { timeout: STEP_TIMEOUT_MS },
  async function (this: CustomWorld, pathKey: string) {
    assert.equal(await nav(this).currentPath(), this.props.get(pathKey));
  },
);
