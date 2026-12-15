import type { Response } from 'playwright';
import { BasePage } from './BasePage';
export class ChannelPage extends BasePage {
  async openChannel(name: string): Promise<Response | null> {
    return this.goto(`/channel/${name.replace(/^\/+/, '')}`);
  }
  async openPath(path: string): Promise<Response | null> {
    return this.goto(path);
  }
  async getTitle(): Promise<string> {
    return this.title();
  }
  async countLinks(): Promise<number> {
    // Fallback: stable attribute `a[href]`; the map lists no data-qa-id for "all links".
    return this.page.locator('a[href]').count();
  }
  /** Waits (auto-polling, no fixed sleep) until more than `min` links exist; returns the final count. */
  async waitForMoreLinksThan(min: number): Promise<number> {
    // Fallback: stable attribute `a[href]`; the map lists no data-qa-id for "all links".
    await this.page
      .waitForFunction((m) => document.querySelectorAll('a[href]').length > m, min)
      .catch(() => undefined);
    return this.countLinks();
  }
  /** Waits for `text` inside `main-section` (Locator_Map); fallback: `main` landmark. Returns whether it became visible. */
  async waitForNotFoundText(text: string): Promise<boolean> {
    const loc = this.qaOr('main-section', this.page.locator('main')).getByText(text).first();
    return loc.waitFor({ state: 'visible' }).then(() => true, () => false);
  }
  /** Waits for `text` to appear in the main area; falls back to checking the final page text. */
  async showsText(text: string): Promise<boolean> {
    if (await this.waitForNotFoundText(text)) return true;
    return (await this.bodyText()).includes(text);
  }
  async bodyText(): Promise<string> {
    // `main-section` per the Locator_Map; fallback: `main` landmark, then `body` (scoped CSS).
    const main = this.qaOr('main-section', this.page.locator('main')).first();
    if ((await main.count()) > 0) return main.innerText();
    return this.page.locator('body').innerText();
  }
}
