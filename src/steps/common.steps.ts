import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { HomePage } from '../pages/HomePage';
import type { CustomWorld } from '../support/world';

When('I open the path {string}', async function (this: CustomWorld, key: string) {
  const path = this.props.get(key);
  this.lastResponse = await new HomePage(this.page, this.profile).open(path);
});

Then('the response status should be {int}', function (this: CustomWorld, status: number) {
  assert.ok(this.lastResponse, 'No response recorded; open a page first');
  assert.equal(this.lastResponse.status(), status);
});

Then('the page title should contain {string}', async function (this: CustomWorld, key: string) {
  const expected = this.props.get(key);
  const title = await new HomePage(this.page, this.profile).getTitle();
  assert.ok(
    title.toLowerCase().includes(expected.toLowerCase()),
    `Title "${title}" does not contain "${expected}"`,
  );
});

Then('the page host should equal the expected host for the current profile', function (this: CustomWorld) {
  const expected = this.props.get(`home.host.${this.profile.name}`);
  assert.equal(new URL(this.page.url()).host, expected);
});
