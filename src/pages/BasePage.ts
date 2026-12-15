import type { Locator, Page, Response } from 'playwright';
import type { ProfileName, ViewportProfile } from '../support/profiles';

/** Quotes a value for use inside a CSS attribute selector. */
export const cssString = (value: string): string => JSON.stringify(value);

export type QaId = string | { desktop: string; mobile: string };

export class BasePage {
  constructor(
    protected readonly page: Page,
    protected readonly profile: ViewportProfile,
  ) {}

  get profileName(): ProfileName {
    return this.profile.name;
  }

  /** Locate by `data-qa-id`; accepts a per-profile id. */
  protected qa(id: QaId): Locator {
    const value = typeof id === 'string' ? id : id[this.profile.name];
    return this.page.getByTestId(value);
  }

  /** `data-qa-id` locator with a fallback used when the id is absent. */
  protected qaOr(id: QaId, fallback: Locator): Locator {
    return this.qa(id).or(fallback);
  }

  async goto(path: string): Promise<Response | null> {
    // Relative paths resolve against the context's baseURL (set from BASE_URL when the session is launched).
    return this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  async title(): Promise<string> {
    return this.page.title();
  }

  async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState('load');
  }
}
