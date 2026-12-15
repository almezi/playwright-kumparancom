// Home page steps for TC-002, TC-027 and TC-029. TC-001 uses the reusable steps in common.steps.ts.
import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { HomePage } from '../pages/HomePage';
import { getConfig } from '../support/config';
import type { CustomWorld } from '../support/world';

// Wait budget from the validated config.
const { timeoutMs } = getConfig();
/** Wait after each scroll for lazy-loaded links; stops early when no more content loads. */
const SCROLL_WAIT_MS = 5000;

Then(
  'the home page should have navigation links for the targets in {string}',
  async function (this: CustomWorld, key: string) {
    const home = new HomePage(this.page, this.profile);
    for (const target of this.props.getList(key)) {
      assert.ok(await home.hasNavLink(target, timeoutMs), `No navigation link found for "${target}"`);
    }
  },
);

Then('the home page should have article links', async function (this: CustomWorld) {
  const home = new HomePage(this.page, this.profile);
  await home.waitForArticleCard(timeoutMs);
  assert.ok((await home.countArticleLinks()) > 0, 'No article links found');
});

When(
  'I scroll the home page down the number of times in {string}',
  async function (this: CustomWorld, key: string) {
    const home = new HomePage(this.page, this.profile);
    this.linkCountBefore = await home.countLinks();
    await home.scrollDown(Number(this.props.get(key)), SCROLL_WAIT_MS);
  },
);

Then('the home page link count should have increased', async function (this: CustomWorld) {
  const home = new HomePage(this.page, this.profile);
  const before = this.linkCountBefore;
  await home.waitForLinkCountAbove(before, timeoutMs).catch(() => undefined);
  const after = await home.countLinks();
  assert.ok(after > before, `Link count did not increase (${before} -> ${after})`);
});

Then('the home page should not overflow horizontally', async function (this: CustomWorld) {
  const home = new HomePage(this.page, this.profile);
  await home.waitForNoHorizontalOverflow(timeoutMs);
  const { scrollWidth, clientWidth } = await home.getOverflow();
  assert.ok(scrollWidth <= clientWidth, `scrollWidth ${scrollWidth} exceeds clientWidth ${clientWidth}`);
});
