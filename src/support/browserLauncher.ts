import { chromium, type BrowserContext } from 'playwright';
import type { EnvConfig } from './config';
import type { ViewportProfile } from './profiles';
import { launchStealth } from './stealthChrome';

export interface BrowserSession {
  context: BrowserContext;
  close(): Promise<void>;
}

export async function launchSession(
  cfg: EnvConfig,
  profile: ViewportProfile
): Promise<BrowserSession> {
  if (cfg.stealth) {
    return launchStealth(cfg, profile);
  }

  const browser = await chromium.launch({ headless: cfg.headless });
  let context: BrowserContext;
  try {
    context = await browser.newContext({ ...profile.contextOptions, baseURL: cfg.baseUrl });
  } catch (err) {
    await browser.close().catch(() => undefined);
    throw err;
  }

  return {
    context,
    async close(): Promise<void> {
      try {
        await context.close();
      } catch (err) {
        console.error('Failed to close browser context:', err);
      }
      try {
        await browser.close();
      } catch (err) {
        console.error('Failed to close browser:', err);
      }
    },
  };
}
