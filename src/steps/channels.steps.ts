import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { ChannelPage } from '../pages/ChannelPage';
import type { CustomWorld } from '../support/world';


When('I open the channel named {string}', async function (this: CustomWorld, name: string) {
  assert.ok(this.props.getList('channels').includes(name), `Channel "${name}" is not in property "channels"`);
  this.lastResponse = await new ChannelPage(this.page, this.profile).openChannel(name);
});
When('I open the section path {string}', async function (this: CustomWorld, path: string) {
  assert.ok(this.props.getList('sections').includes(path), `Section "${path}" is not in property "sections"`);
  this.lastResponse = await new ChannelPage(this.page, this.profile).openPath(path);
});
Then('the channel or section page title should not be empty', async function (this: CustomWorld) {
  const title = await new ChannelPage(this.page, this.profile).getTitle();
  assert.ok(title.trim().length > 0, 'Page title is empty');
});
Then('the channel page should have more than {string} links', async function (this: CustomWorld, key: string) {
  const min = Number(this.props.get(key));
  const count = await new ChannelPage(this.page, this.profile).waitForMoreLinksThan(min);
  assert.ok(count > min, `Found ${count} links, expected more than ${min}`);
});
Then('the not-found page should display the text {string}', async function (this: CustomWorld, key: string) {
  const expected = this.props.get(key);
  const channel = new ChannelPage(this.page, this.profile);
  assert.ok(await channel.showsText(expected), `Page text does not contain "${expected}"`);
});
