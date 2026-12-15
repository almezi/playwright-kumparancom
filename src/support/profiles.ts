import { devices, type BrowserContextOptions } from 'playwright';

export type ProfileName = 'desktop' | 'mobile';

export interface ViewportProfile {
  name: ProfileName;
  contextOptions: BrowserContextOptions;
}

const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const profiles: Record<ProfileName, ViewportProfile> = {
  desktop: {
    name: 'desktop',
    contextOptions: {
      viewport: { width: 1366, height: 768 },
      userAgent: DESKTOP_USER_AGENT,
      isMobile: false,
      hasTouch: false,
    },
  },
  mobile: {
    name: 'mobile',
    contextOptions: { ...devices['iPhone 16'], hasTouch: true },
  },
};

export function getProfile(name: string): ViewportProfile {
  if (Object.prototype.hasOwnProperty.call(profiles, name)) {
    return profiles[name as ProfileName];
  }
  throw new Error(
    `Unknown profile "${name}". Valid profiles: ${Object.keys(profiles).join(', ')}`,
  );
}
