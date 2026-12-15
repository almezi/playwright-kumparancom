import type { Response } from 'playwright';
import { isArticlePath } from '../support/articlePath';
import { BasePage, cssString } from './BasePage';

export class HomePage extends BasePage {
  async open(path = '/'): Promise<Response | null> {
    return this.goto(path);
  }

  async getTitle(): Promise<string> {
    return this.title();
  }

  /** Nav links have no data-qa-id; they sit under `navbar` / `first-sub-navbar` per the Locator_Map. */
  private navLinks(target: string) {
    const t = target.replace(/^\/+/, '');
    // Fallback: stable attribute (href); the map lists no data-qa-id on these links.
    return this.page.locator(
      [
        `a[href=${cssString(`/${t}`)}]`,
        `a[href^=${cssString(`/${t}/`)}]`,
        `a[href^=${cssString(`/${t}?`)}]`,
        `a[href$=${cssString(`kumparan.com/${t}`)}]`,
      ].join(', '),
    );
  }

  /**
   * Waits (auto-wait, attached state) for a nav link to the target, since the
   * mobile header hydrates after domcontentloaded and may be collapsed.
   */
  async hasNavLink(target: string, timeout: number): Promise<boolean> {
    try {
      await this.navLinks(target).first().waitFor({ state: 'attached', timeout });
      return true;
    } catch {
      return false;
    }
  }

  async countNavLinks(target: string): Promise<number> {
    return this.navLinks(target).count();
  }

  /** Polls until the page has no horizontal overflow; skeleton placeholders overflow briefly on mobile. */
  async waitForNoHorizontalOverflow(timeout: number): Promise<void> {
    await this.page
      .waitForFunction(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        undefined,
        { timeout },
      )
      .catch(() => undefined); // the Then step asserts the final values
  }

  /** Waits for an article card link (`media-card-media`). No fallback: the caller asserts on the article link count. */
  async waitForArticleCard(timeout: number): Promise<void> {
    await this.qa('media-card-media').first().waitFor({ state: 'attached', timeout }).catch(() => undefined);
  }

  async countArticleLinks(): Promise<number> {
    const paths = await this.page.$$eval('a[href]', (as) =>
      as.map((a) => new URL((a as HTMLAnchorElement).href, location.href).pathname),
    );
    return paths.filter(isArticlePath).length;
  }

  async countLinks(): Promise<number> {
    // Fallback: stable attribute `a[href]`; the map lists no data-qa-id for "all links".
    return this.page.locator('a[href]').count();
  }

  /** Infinite scroll loader (`loader`); no fallback needed per the Locator_Map. */
  get loader() {
    return this.qa('loader');
  }

  /** Polls in the page until the link count exceeds `n` (no fixed sleep). */
  async waitForLinkCountAbove(n: number, timeout: number): Promise<void> {
    await this.page.waitForFunction((c) => document.querySelectorAll('a[href]').length > c, n, { timeout });
  }

  /** Scrolls to the bottom `times` times, waiting up to `waitMs` after each for more links to load. */
  async scrollDown(times: number, waitMs: number): Promise<void> {
    for (let i = 0; i < times; i++) {
      const before = await this.countLinks();
      await this.page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      // Condition wait (no fixed sleep): a bounded wait for more links; the Then step asserts the outcome.
      await this.page
        .waitForFunction((n) => document.querySelectorAll('a[href]').length > n, before, { timeout: waitMs })
        .catch(() => undefined);
    }
  }

  async getOverflow(): Promise<{ scrollWidth: number; clientWidth: number }> {
    return this.page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
  }
}
