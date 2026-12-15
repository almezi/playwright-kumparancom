import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { ChannelPage } from '../pages/ChannelPage';
import { loadConfig } from '../support/config';
import { getCredentials } from '../support/credentials';
import type { CustomWorld } from '../support/world';

// setDefaultTimeout in hooks.ts is applied too late, so set the step timeout explicitly.
const STEP = { timeout: loadConfig().stepTimeoutMs };

// Resolved at runtime: LoginPage is added by another task (10.6).
const LOGIN_PAGE_MODULE = '../pages/LoginPage';

Given('all XHR and fetch requests of this scenario are aborted', STEP, async function (this: CustomWorld) {
  // Registered on the scenario's own context, so the route ends with the context.
  await this.session.context.route('**/*', (route) => {
    const type = route.request().resourceType();
    return type === 'xhr' || type === 'fetch' ? route.abort() : route.continue();
  });
});

Then('the page should still render visible text', STEP, async function (this: CustomWorld) {
  const text = (await new ChannelPage(this.page, this.profile).bodyText()).trim();
  assert.ok(text.length > 0, 'Page rendered no visible text with XHR and fetch aborted');
});

When('I open the path {string} with a step timeout', STEP, async function (this: CustomWorld, key: string) {
  this.lastResponse = await new ChannelPage(this.page, this.profile).openPath(this.props.get(key));
});

When('I open a path of {string} characters', STEP, async function (this: CustomWorld, key: string) {
  const length = Number(this.props.get(key));
  assert.ok(Number.isInteger(length) && length > 1, `Invalid length for "${key}"`);
  const path = '/' + 'a'.repeat(length - 1);
  this.lastResponse = await new ChannelPage(this.page, this.profile).openPath(path);
});

Given('I sign in with the free account from the environment for the paywall check', STEP, async function (this: CustomWorld) {
  const creds = getCredentials();
  assert.ok(creds, 'KQ_EMAIL and KQ_PASSWORD must be set');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require(LOGIN_PAGE_MODULE);
  const login = new mod.LoginPage(this.page, this.profile);
  await login.login(creds.email, creds.password);
  this.loggedIn = true;
});

When('I open the kumparanPLUS article URL {string}', STEP, async function (this: CustomWorld, key: string) {
  this.lastResponse = await new ChannelPage(this.page, this.profile).openPath(this.props.get(key));
});

Then('the kumparanPLUS paywall should be shown', STEP, async function (this: CustomWorld) {
  // No data-qa-id observed for the paywall (Locator_Map); fallback: visible text in the main area.
  const paywall = this.page
    .locator('main')
    .getByText(/kumparanPLUS|berlangganan|langganan/i)
    .first();
  await paywall.waitFor({ state: 'visible' });
});

Then('the full article text should not be in the page HTML', STEP, async function (this: CustomWorld) {
  assert.ok(this.lastResponse, 'No response recorded; open a page first');
  const html = await this.lastResponse.text();
  // Unauthenticated-style paywall: the full body paragraphs must not be served.
  const paragraphs = (html.match(/data-qa-id="story-paragraph"/g) ?? []).length;
  assert.ok(paragraphs < 3, `Full article text found in HTML (${paragraphs} story-paragraph nodes)`);
});
