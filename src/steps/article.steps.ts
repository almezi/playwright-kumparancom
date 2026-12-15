import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { ArticlePage } from '../pages/ArticlePage';
import { HomePage } from '../pages/HomePage';
import type { CustomWorld } from '../support/world';

// Cucumber's default step timeout is 5s; real-site navigation needs longer.
const NAV = { timeout: 60_000 };

When('I open the first article link found on the home page', NAV, async function (this: CustomWorld) {
  await new HomePage(this.page, this.profile).open(this.props.get('home.path'));
  const article = new ArticlePage(this.page, this.profile);
  this.lastResponse = await article.openHref(await article.findFirstArticleHref());
});

When('I open the first topic link found on the home page', NAV, async function (this: CustomWorld) {
  await new HomePage(this.page, this.profile).open(this.props.get('home.path'));
  const article = new ArticlePage(this.page, this.profile);
  this.lastResponse = await article.openHref(await article.findFirstTopicHref());
});

Then('the article og:title and og:image should not be empty', NAV, async function (this: CustomWorld) {
  const article = new ArticlePage(this.page, this.profile);
  assert.notEqual((await article.metaContent('og:title')).trim(), '', 'og:title is empty');
  assert.notEqual((await article.metaContent('og:image')).trim(), '', 'og:image is empty');
});

Then('the canonical URL should contain the article path', NAV, async function (this: CustomWorld) {
  const article = new ArticlePage(this.page, this.profile);
  const canonical = await article.canonicalHref();
  const path = article.currentPath();
  assert.ok(canonical.includes(path), `Canonical "${canonical}" does not contain path "${path}"`);
});

Then('the response status should be below {string}', function (this: CustomWorld, key: string) {
  assert.ok(this.lastResponse, 'No response recorded; open a page first');
  const max = Number(this.props.get(key));
  assert.ok(this.lastResponse.status() < max, `Status ${this.lastResponse.status()} is not below ${max}`);
});

Then('the browser should not have been redirected to the login page', function (this: CustomWorld) {
  const path = new ArticlePage(this.page, this.profile).currentPath();
  const loginPath = this.props.get('login.path');
  assert.ok(!path.startsWith(loginPath), `Redirected to login: ${path}`);
});
