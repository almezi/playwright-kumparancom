import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { APIResponse } from 'playwright';
import { loadConfig } from '../support/config';
import type { CustomWorld } from '../support/world';

interface HttpState {
  robots?: APIResponse;
  robotsBody?: string;
  sitemap?: APIResponse;
  redirect?: APIResponse;
  dclMs?: number;
}

// Per-scenario state keyed by World, so world.ts stays untouched.
const state = new WeakMap<CustomWorld, HttpState>();

function stateOf(world: CustomWorld): HttpState {
  let s = state.get(world);
  if (!s) {
    s = {};
    state.set(world, s);
  }
  return s;
}

When(
  'I request the site resources {string} and {string}',
  { timeout: loadConfig().stepTimeoutMs },
  async function (this: CustomWorld, robotsKey: string, sitemapKey: string) {
    const base = this.config.baseUrl;
    const request = this.session.context.request;
    const s = stateOf(this);
    s.robots = await request.get(new URL(this.props.get(robotsKey), base).toString());
    s.robotsBody = await s.robots.text();
    s.sitemap = await request.get(new URL(this.props.get(sitemapKey), base).toString());
  },
);

Then(
  'both resources should respond with status {int}',
  { timeout: loadConfig().stepTimeoutMs },
  function (this: CustomWorld, status: number) {
    const s = stateOf(this);
    assert.ok(s.robots && s.sitemap, 'Resources were not requested');
    assert.equal(s.robots.status(), status, `robots.txt status (${s.robots.url()})`);
    assert.equal(s.sitemap.status(), status, `sitemap.xml status (${s.sitemap.url()})`);
  },
);

Then('the robots file should reference the sitemap', { timeout: loadConfig().stepTimeoutMs }, function (this: CustomWorld) {
  const s = stateOf(this);
  assert.ok(s.robotsBody !== undefined, 'robots.txt was not requested');
  assert.match(s.robotsBody, /^\s*sitemap\s*:/im, 'robots.txt has no Sitemap directive');
});

When(
  'I request the plain HTTP home URL without following redirects',
  { timeout: loadConfig().stepTimeoutMs },
  async function (this: CustomWorld) {
    stateOf(this).redirect = await this.session.context.request.get(this.props.get('http.url'), {
      maxRedirects: 0,
    });
  },
);

Then(
  'the HTTP response should be a redirect to an https location',
  { timeout: loadConfig().stepTimeoutMs },
  function (this: CustomWorld) {
    const res = stateOf(this).redirect;
    assert.ok(res, 'No redirect response recorded');
    assert.ok(res.status() >= 300 && res.status() < 400, `Expected 3xx, got ${res.status()}`);
    const location = res.headers()['location'];
    assert.ok(location, 'Redirect has no Location header');
    assert.ok(/^https:\/\//i.test(location), `Location is not https: ${location}`);
  },
);

When(
  'I measure the DOMContentLoaded time of the page',
  { timeout: loadConfig().stepTimeoutMs },
  async function (this: CustomWorld) {
    // Condition wait: the event-end timestamp is 0 until the DCL handlers finish.
    await this.page.waitForFunction(
      () => {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        return !!nav && nav.domContentLoadedEventEnd > 0;
      },
      undefined,
      { timeout: this.config.timeoutMs },
    );
    stateOf(this).dclMs = await this.page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return nav.domContentLoadedEventEnd - nav.startTime;
    });
  },
);

Then(
  'the DOMContentLoaded time should be below the property {string} milliseconds',
  { timeout: loadConfig().stepTimeoutMs },
  function (this: CustomWorld, key: string) {
    const max = Number(this.props.get(key));
    const dcl = stateOf(this).dclMs;
    assert.ok(dcl !== undefined, 'DOMContentLoaded was not measured');
    assert.ok(dcl < max, `DOMContentLoaded took ${Math.round(dcl)} ms, limit ${max} ms`);
  },
);
