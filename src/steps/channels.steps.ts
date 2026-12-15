import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { ChannelPage } from '../pages/ChannelPage';
import { loadConfig } from '../support/config';
import type { CustomWorld } from '../support/world';

// Explicit step timeout so Playwright waits (TIMEOUT_MS) are not cut off by Cucumber's 5 s default.
const STEP = { timeout: loadConfig().stepTimeoutMs };

When('I open the channel named {string}', STEP, async function (this: CustomWorld, name: string) {
  assert.ok(this.props.getList('channels').includes(name), `Channel "${name}" is not in property "channels"`);
  this.lastResponse = await new ChannelPage(this.page, this.profile).openChannel(name);
});
When('I open the section path {string}', STEP, async function (this: CustomWorld, path: string) {
  assert.ok(this.props.getList('sections').includes(path), `Section "${path}" is not in property "sections"`);
  this.lastResponse = await new ChannelPage(this.page, this.profile).openPath(path);
});
Then('the channel or section page title should not be empty', STEP, async function (this: CustomWorld) {
  const title = await new ChannelPage(this.page, this.profile).getTitle();
  assert.ok(title.trim().length > 0, 'Page title is empty');
});
Then('the channel page should have more than {string} links', STEP, async function (this: CustomWorld, key: string) {
  const min = Number(this.props.get(key));
  const count = await new ChannelPage(this.page, this.profile).waitForMoreLinksThan(min);
  assert.ok(count > min, `Found ${count} links, expected more than ${min}`);
});
Then('the not-found page should display the text {string}', STEP, async function (this: CustomWorld, key: string) {
  const expected = this.props.get(key);
  const channel = new ChannelPage(this.page, this.profile);
  if (await channel.waitForNotFoundText(expected)) return;
  const text = await channel.bodyText();
  assert.ok(text.includes(expected), `Page text does not contain "${expected}"`);
});
