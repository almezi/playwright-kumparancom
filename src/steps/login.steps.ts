import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { LoginPage } from '../pages/LoginPage';
import { loadConfig } from '../support/config';
import { getCredentials } from '../support/credentials';
import type { CustomWorld } from '../support/world';

// setDefaultTimeout in hooks.ts is applied too late, so set the step timeout explicitly.
const STEP = { timeout: loadConfig().stepTimeoutMs };

const loginPage = (w: CustomWorld) => new LoginPage(w.page, w.profile);

Given('I am on the login page', STEP, async function (this: CustomWorld) {
  await loginPage(this).open(this.props.get('login.path'));
});

When(
  'I submit the login form with email {string} and password {string}',
  STEP,
  async function (this: CustomWorld, emailKey: string, passwordKey: string) {
    await loginPage(this).submitForm(this.props.get(emailKey), this.props.get(passwordKey));
  },
);

When('I submit the empty login form', STEP, async function (this: CustomWorld) {
  await loginPage(this).submit();
});

When(
  'I enter the valid-format email {string} and password {string}',
  STEP,
  async function (this: CustomWorld, emailKey: string, passwordKey: string) {
    await loginPage(this).fillForm(this.props.get(emailKey), this.props.get(passwordKey));
  },
);

When(
  'I submit the login form with an email of {string} characters and password {string}',
  STEP,
  async function (this: CustomWorld, lengthKey: string, passwordKey: string) {
    const length = Number(this.props.get(lengthKey));
    assert.ok(Number.isInteger(length) && length > 0, `Invalid length for "${lengthKey}"`);
    const email = 'a'.repeat(length - '@example.com'.length) + '@example.com';
    await loginPage(this).submitForm(email, this.props.get(passwordKey));
  },
);

Then('the login message {string} should be shown', STEP, async function (this: CustomWorld, key: string) {
  await loginPage(this).message(this.props.get(key)).waitFor({ state: 'visible' });
});

Then('the login message {string} should not be shown', STEP, async function (this: CustomWorld, key: string) {
  await loginPage(this).message(this.props.get(key)).waitFor({ state: 'hidden' });
});

Then(
  'the login page URL path should still equal the property {string}',
  STEP,
  async function (this: CustomWorld, key: string) {
    assert.equal(new URL(this.page.url()).pathname, this.props.get(key));
  },
);

Then('the login page should still be rendered', STEP, async function (this: CustomWorld) {
  assert.ok(!this.page.isClosed(), 'Page crashed or closed');
  await loginPage(this).emailInput.waitFor({ state: 'visible' });
});

Given('I am logged in with the account from the environment', STEP, async function (this: CustomWorld) {
  const creds = getCredentials();
  assert.ok(creds, 'KQ_EMAIL and KQ_PASSWORD must be set');
  await loginPage(this).login(creds.email, creds.password);
  this.loggedIn = true;
});

When('I log out and press the browser Back button', STEP, async function (this: CustomWorld) {
  await loginPage(this).logout();
  this.loggedIn = false;
  await this.page.goBack({ waitUntil: 'domcontentloaded' });
});

Then('the logged-out login button should be shown', STEP, async function (this: CustomWorld) {
  const link = await loginPage(this).revealLoginLink();
  await link.waitFor({ state: 'visible' });
  const text = (await link.innerText()).trim();
  assert.equal(text, this.props.get('logged.out.button'));
});

/** Auth-like cookies, ignoring the analytics cookies the site sets for every visitor (web_tracker_*, _twsid). */
async function sessionCookies(w: CustomWorld): Promise<string[]> {
  const pattern = new RegExp(w.props.get('security.auth.cookie.pattern'), 'i');
  const cookies = await w.session.context.cookies();
  return cookies.filter((c) => pattern.test(c.name) && !/^(web_tracker_|_twsid$)/i.test(c.name)).map((c) => c.name);
}

Then('no login session should have been created', STEP, async function (this: CustomWorld) {
  const found = await sessionCookies(this);
  assert.deepEqual(found, [], `Session cookies created by an empty login: ${found.join(', ')}`);
});

Then('the session should have ended', STEP, async function (this: CustomWorld) {
  const found = await sessionCookies(this);
  assert.deepEqual(found, [], `Auth-like cookies remain after logout: ${found.join(', ')}`);
});
