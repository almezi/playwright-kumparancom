import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { HomePage } from '../pages/HomePage';
import { sessionCookies } from '../support/cookies';
import type { CustomWorld } from '../support/world';

/** How long to wait for a redirect to settle before asserting the final path. */
const REDIRECT_SETTLE_MS = 3500;

const dialogs = new WeakMap<Page, string[]>();

Given('I listen for browser dialogs', function (this: CustomWorld) {
  const seen: string[] = [];
  dialogs.set(this.page, seen);
  this.page.on('dialog', async (dialog) => {
    seen.push(`${dialog.type()}: ${dialog.message()}`);
    await dialog.dismiss().catch(() => undefined);
  });
});

When('I open the XSS script query', async function (this: CustomWorld) {
  this.lastResponse = await new HomePage(this.page, this.profile).open(this.props.get('xss.query'));
  await this.page.waitForLoadState('load').catch(() => undefined);
});

When('I open the XSS image payload query', async function (this: CustomWorld) {
  const url = `/?q=${this.props.get('xss.img.payload')}`;
  this.lastResponse = await new HomePage(this.page, this.profile).open(url);
  await this.page.waitForLoadState('load').catch(() => undefined);
});

Then('no browser dialog should have appeared', function (this: CustomWorld) {
  const seen = dialogs.get(this.page);
  assert.ok(seen, 'Dialog listener was not registered');
  assert.deepEqual(seen, [], `Unexpected dialogs: ${seen.join('; ')}`);
});

Then(
  'the page source should not contain the raw property {string}',
  async function (this: CustomWorld, key: string) {
    const raw = this.props.get(key);
    const html = await this.page.content();
    assert.ok(!html.includes(raw), `Page source contains unescaped payload ${raw}`);
  },
);

Then(
  'the final URL path should equal the property {string}',
  async function (this: CustomWorld, key: string) {
    const expected = this.props.get(key);
    await this.page.waitForURL((u) => u.pathname === expected, { timeout: REDIRECT_SETTLE_MS }).catch(() => undefined);
    assert.equal(new URL(this.page.url()).pathname, expected);
  },
);

Then('the browser context should hold no authentication cookie', async function (this: CustomWorld) {
  const offending = await sessionCookies(this);
  assert.deepEqual(offending, [], `Auth-like cookies set for a guest: ${offending.join(', ')}`);
});

When('I open guest-protected path number {int}', async function (this: CustomWorld, index: number) {
  const paths = this.props.getList('guest.protected.paths');
  assert.ok(index < paths.length, `No guest-protected path at index ${index}`);
  this.lastResponse = await new HomePage(this.page, this.profile).open(paths[index]);
  await this.page.waitForLoadState('load').catch(() => undefined);
});

Then(
  'the guest should be redirected to login or denied with status 401, 403 or 404',
  function (this: CustomWorld) {
    const loginPath = this.props.get('login.redirect.path');
    const denied = this.props.getList('security.guest.denied.statuses').map(Number);
    const atLogin = new URL(this.page.url()).pathname.startsWith(loginPath);
    const status = this.lastResponse?.status();
    assert.ok(
      atLogin || (status !== undefined && denied.includes(status)),
      `Not redirected to ${loginPath} and status ${status} is not in ${denied.join(',')} (url ${this.page.url()})`,
    );
  },
);
