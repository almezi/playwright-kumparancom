import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { LoginPage } from '../pages/LoginPage';
import { sessionCookies } from '../support/cookies';
import { getCredentials } from '../support/credentials';
import type { CustomWorld } from '../support/world';

const DOMAIN = '@example.com';

const loginPage = (w: CustomWorld) => new LoginPage(w.page, w.profile);

Given('I am on the login page', async function (this: CustomWorld) {
  await loginPage(this).open(this.props.get('login.path'));
});

When(
  'I submit the login form with email {string} and password {string}',
  async function (this: CustomWorld, emailKey: string, passwordKey: string) {
    await loginPage(this).submitForm(this.props.get(emailKey), this.props.get(passwordKey));
  },
);

When('I submit the empty login form', async function (this: CustomWorld) {
  await loginPage(this).submit();
});

When(
  'I enter the valid-format email {string} and password {string}',
  async function (this: CustomWorld, emailKey: string, passwordKey: string) {
    await loginPage(this).fillForm(this.props.get(emailKey), this.props.get(passwordKey));
  },
);

When(
  'I submit the login form with an email of {string} characters and password {string}',
  async function (this: CustomWorld, lengthKey: string, passwordKey: string) {
    const length = Number(this.props.get(lengthKey));
    assert.ok(
      Number.isInteger(length) && length > DOMAIN.length,
      `Property "${lengthKey}" must be an integer longer than "${DOMAIN}" (${DOMAIN.length}), got "${this.props.get(lengthKey)}"`,
    );
    const email = 'a'.repeat(length - DOMAIN.length) + DOMAIN;
    await loginPage(this).submitForm(email, this.props.get(passwordKey));
  },
);

Then('the login message {string} should be shown', async function (this: CustomWorld, key: string) {
  await loginPage(this).message(this.props.get(key)).waitFor({ state: 'visible' });
});

Then('the login message {string} should not be shown', async function (this: CustomWorld, key: string) {
  await loginPage(this).message(this.props.get(key)).waitFor({ state: 'hidden' });
});

Then(
  'the login page URL path should still equal the property {string}',
  async function (this: CustomWorld, key: string) {
    assert.equal(new URL(this.page.url()).pathname, this.props.get(key));
  },
);

Then('the login page should still be rendered', async function (this: CustomWorld) {
  assert.ok(!this.page.isClosed(), 'Page crashed or closed');
  await loginPage(this).emailInput.waitFor({ state: 'visible' });
});

Given('I am logged in with the account from the environment', async function (this: CustomWorld) {
  const creds = getCredentials();
  assert.ok(creds, 'KQ_EMAIL and KQ_PASSWORD must be set');
  await loginPage(this).login(creds.email, creds.password);
  this.loggedIn = true;
});

When('I log out and press the browser Back button', async function (this: CustomWorld) {
  await loginPage(this).logout();
  this.loggedIn = false;
  await this.page.goBack({ waitUntil: 'domcontentloaded' });
});

Then('the logged-out login button should be shown', async function (this: CustomWorld) {
  const link = await loginPage(this).revealLoginLink();
  await link.waitFor({ state: 'visible' });
  const text = (await link.innerText()).trim();
  assert.equal(text, this.props.get('logged.out.button'));
});

Then('no login session should have been created', async function (this: CustomWorld) {
  const found = await sessionCookies(this);
  assert.deepEqual(found, [], `Session cookies created by an empty login: ${found.join(', ')}`);
});

Then('the session should have ended', async function (this: CustomWorld) {
  const found = await sessionCookies(this);
  assert.deepEqual(found, [], `Auth-like cookies remain after logout: ${found.join(', ')}`);
});
