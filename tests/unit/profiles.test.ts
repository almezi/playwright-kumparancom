import { describe, it, expect } from 'vitest';
import { getProfile } from '../../src/support/profiles';

// Validates: Requirements 3.5
describe('getProfile', () => {
  it('returns the desktop profile at 1366x768', () => {
    const p = getProfile('desktop');
    expect(p.name).toBe('desktop');
    expect(p.contextOptions.viewport).toEqual({ width: 1366, height: 768 });
    expect(p.contextOptions.isMobile).toBe(false);
  });

  it('returns the mobile profile with mobile emulation', () => {
    const p = getProfile('mobile');
    expect(p.name).toBe('mobile');
    expect(p.contextOptions.isMobile).toBe(true);
    expect(p.contextOptions.hasTouch).toBe(true);
  });

  it('throws on an unknown profile and lists valid names', () => {
    expect(() => getProfile('tablet')).toThrow(/Unknown profile "tablet".*desktop, mobile/);
  });

  it('does not treat prototype keys as profiles', () => {
    expect(() => getProfile('toString')).toThrow(/Unknown profile/);
  });
});
