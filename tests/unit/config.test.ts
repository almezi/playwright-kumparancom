import { describe, it, expect } from 'vitest';
import { loadConfig } from '../../src/support/config';

// Validates: Requirements 3.4
describe('loadConfig', () => {
  it('applies defaults for an empty environment', () => {
    expect(loadConfig({})).toEqual({
      baseUrl: 'https://kumparan.com',
      headless: true,
      timeoutMs: 30000,
      profile: 'desktop',
      stealth: false,
      chromePath: undefined,
      retry: 1,
      parallel: 2,
      stepTimeoutMs: 60000,
    });
  });

  it('reads overrides from the environment', () => {
    const cfg = loadConfig({
      BASE_URL: 'https://example.com',
      HEADLESS: 'false',
      TIMEOUT_MS: '5000',
      PROFILE: 'mobile',
      STEALTH: 'true',
      CHROME_PATH: '/usr/bin/chrome',
      RETRY: '0',
      PARALLEL: '4',
      STEP_TIMEOUT_MS: '90000',
    });
    expect(cfg).toEqual({
      baseUrl: 'https://example.com',
      headless: false,
      timeoutMs: 5000,
      profile: 'mobile',
      stealth: true,
      chromePath: '/usr/bin/chrome',
      retry: 0,
      parallel: 4,
      stepTimeoutMs: 90000,
    });
  });

  it('falls back to defaults for invalid numbers and booleans', () => {
    const cfg = loadConfig({ TIMEOUT_MS: 'abc', HEADLESS: 'maybe', RETRY: '-2' });
    expect(cfg.timeoutMs).toBe(30000);
    expect(cfg.headless).toBe(true);
    expect(cfg.retry).toBe(1);
  });

  it('falls back for TIMEOUT_MS=0 or negative so Playwright timeouts stay enabled', () => {
    for (const bad of ['0', '-1']) expect(loadConfig({ TIMEOUT_MS: bad }).timeoutMs).toBe(30000);
  });

  it('falls back for invalid PARALLEL and STEP_TIMEOUT_MS', () => {
    for (const bad of ['abc', '0', '-1', '']) {
      const cfg = loadConfig({ PARALLEL: bad, STEP_TIMEOUT_MS: bad });
      expect(cfg.parallel).toBe(2);
      expect(cfg.stepTimeoutMs).toBe(60000);
    }
  });

  it('throws on an unknown profile', () => {
    expect(() => loadConfig({ PROFILE: 'tablet' })).toThrow(/Unknown profile "tablet"/);
  });
});
