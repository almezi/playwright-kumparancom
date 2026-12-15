import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getCredentials, redact, REDACTED } from '../../src/support/credentials';

// Validates: Requirements 10.4, 10.5
describe('credentials', () => {
  let saved: { e?: string; p?: string };

  beforeEach(() => {
    saved = { e: process.env.KQ_EMAIL, p: process.env.KQ_PASSWORD };
    delete process.env.KQ_EMAIL;
    delete process.env.KQ_PASSWORD;
  });

  afterEach(() => {
    if (saved.e === undefined) delete process.env.KQ_EMAIL;
    else process.env.KQ_EMAIL = saved.e;
    if (saved.p === undefined) delete process.env.KQ_PASSWORD;
    else process.env.KQ_PASSWORD = saved.p;
  });

  it('returns undefined when both are missing', () => {
    expect(getCredentials()).toBeUndefined();
  });

  it('returns undefined when only one is set', () => {
    process.env.KQ_EMAIL = 'a@b.com';
    expect(getCredentials()).toBeUndefined();
    delete process.env.KQ_EMAIL;
    process.env.KQ_PASSWORD = 'pw';
    expect(getCredentials()).toBeUndefined();
  });

  it('returns both values when set', () => {
    process.env.KQ_EMAIL = 'a@b.com';
    process.env.KQ_PASSWORD = 'pw';
    expect(getCredentials()).toEqual({ email: 'a@b.com', password: 'pw' });
  });

  it('redacts email and password from text', () => {
    process.env.KQ_EMAIL = 'a@b.com';
    process.env.KQ_PASSWORD = 'hunter2';
    const out = redact('login a@b.com with hunter2, again hunter2');
    expect(out).toBe(`login ${REDACTED} with ${REDACTED}, again ${REDACTED}`);
    expect(out).not.toContain('hunter2');
  });

  it('leaves text unchanged when no credentials are set', () => {
    expect(redact('nothing secret')).toBe('nothing secret');
  });
});
