import type { Response } from 'playwright';
import { BasePage } from './BasePage';

// Article links look like /<author>/<slug>-<id>; these first segments are not articles.
const NON_ARTICLE_SEGMENTS = new Set([
  'topic', 'channel', 'user', 'breakingnews', 'feed', 'video-story', 'audio-story',
  'kumparan-plus', 'opini-cerita', 'search', 'login', 'register', 'trending', 'tag',
]);

export class ArticlePage extends BasePage {
  private async hrefsOnHome(): Promise<string[]> {
    // `media-card-media` per the Locator_Map; fallback: stable attribute `a[href]`.
    await this.qaOr('media-card-media', this.page.locator('a[href]')).first().waitFor({ state: 'attached' });
    return this.page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).href));
  }

  private toPath(href: string): string | undefined {
    try {
      const u = new URL(href);
      return /(^|\.)kumparan\.com$/.test(u.hostname) ? u.pathname : undefined;
    } catch {
      return undefined;
    }
  }

  async findFirstArticleHref(): Promise<string> {
    const hrefs = await this.hrefsOnHome();
    const found = hrefs.find((h) => {
      const p = this.toPath(h);
      if (!p) return false;
      const parts = p.split('/').filter(Boolean);
      return parts.length === 2 && !NON_ARTICLE_SEGMENTS.has(parts[0]) && /-[0-9A-Za-z]{8,}$/.test(parts[1]);
    });
    if (!found) throw new Error('No article link found on the page');
    return found;
  }

  async findFirstTopicHref(): Promise<string> {
    // Topic links render after the article cards on mobile, so wait for one first.
    // No data-qa-id per the Locator_Map; fallback: stable attribute `a[href^="/topic/"]`.
    await this.page.locator('a[href^="/topic/"], a[href*="kumparan.com/topic/"]').first().waitFor({ state: 'attached' });
    const hrefs = await this.hrefsOnHome();
    const found = hrefs.find((h) => this.toPath(h)?.startsWith('/topic/'));
    if (!found) throw new Error('No /topic/* link found on the page');
    return found;
  }

  async openHref(href: string): Promise<Response | null> {
    return this.goto(href);
  }

  async metaContent(property: string): Promise<string> {
    // Fallback: stable attribute `meta[property]`; no data-qa-id exists for meta tags.
    const loc = this.page.locator(`meta[property="${property}"]`).first();
    await loc.waitFor({ state: 'attached' });
    return (await loc.getAttribute('content')) ?? '';
  }

  async canonicalHref(): Promise<string> {
    // Fallback: stable attribute `link[rel="canonical"]`; no data-qa-id exists for link tags.
    const loc = this.page.locator('link[rel="canonical"]').first();
    await loc.waitFor({ state: 'attached' });
    return (await loc.getAttribute('href')) ?? '';
  }

  currentPath(): string {
    return new URL(this.page.url()).pathname;
  }
}
