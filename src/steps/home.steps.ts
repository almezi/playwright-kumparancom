// Home page steps for TC-002, TC-027 and TC-029. TC-001 uses the reusable steps in common.steps.ts.
import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { HomePage } from '../pages/HomePage';
import { loadConfig } from '../support/config';
import type { CustomWorld } from '../support/world';

// Immutable settings read once; explicit step timeouts so these steps never fall back to Cucumber's 5 s default.
const { timeoutMs, stepTimeoutMs } = loadConfig();
const STEP = { timeout: stepTimeoutMs };

const linkCountBefore = new WeakMap<CustomWorld, number>();

Then(
  'the home page should have navigation links for the targets in {string}',
  STEP,
  async function (this: CustomWorld, key: string) {
    const home = new HomePage(this.page, this.profile);
    for (const target of this.props.getList(key)) {
      assert.ok(await home.hasNavLink(target, timeoutMs), `No navigation link found for "${target}"`);
    }
  },
);

Then('the home page should have article links', STEP, async function (this: CustomWorld) {
  const home = new HomePage(this.page, this.profile);
  await home.waitForArticleCard(timeoutMs);
  assert.ok((await home.countArticleLinks()) > 0, 'No article links found');
});

When(
  'I scroll the home page down the number of times in {string}',
  STEP,
  async function (this: CustomWorld, key: string) {
    const home = new HomePage(this.page, this.profile);
    linkCountBefore.set(this, await home.countLinks());
    await home.scrollDown(Number(this.props.get(key)));
  },
);

Then('the home page link count should have increased', STEP, async function (this: CustomWorld) {
  const home = new HomePage(this.page, this.profile);
  const before = linkCountBefore.get(this) ?? 0;
  await home.waitForLinkCountAbove(before, timeoutMs).catch(() => undefined);
  const after = await home.countLinks();
  assert.ok(after > before, `Link count did not increase (${before} -> ${after})`);
});

Then('the home page should not overflow horizontally', STEP, async function (this: CustomWorld) {
  const home = new HomePage(this.page, this.profile);
  await home.waitForNoHorizontalOverflow(timeoutMs);
  const { scrollWidth, clientWidth } = await home.getOverflow();
  assert.ok(scrollWidth <= clientWidth, `scrollWidth ${scrollWidth} exceeds clientWidth ${clientWidth}`);
});
