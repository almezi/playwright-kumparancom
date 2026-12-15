import type { Response } from 'playwright';
import { BasePage, cssString } from './BasePage';

const withoutTrailingSlash = (path: string): string => path.replace(/\/+$/, '') || '/';

export class NavigationPage extends BasePage {
  async open(path: string): Promise<Response | null> {
    return this.goto(path);
  }

  /** Clicks the first visible link to `href` (trailing slash ignored) and waits until the URL path matches. */
  async clickLinkEndingWith(href: string): Promise<void> {
    // data-qa-id container per the Locator_Map; the links have no id, so fall back to the
    // stable href attribute inside it. The same normalization drives the lookup and the wait.
    const container = this.qa({ desktop: 'first-sub-navbar', mobile: 'navbar' });
    const wanted = withoutTrailingSlash(href);
    const link = container
      .locator(`a[href$=${cssString(wanted)}]:visible, a[href$=${cssString(`${wanted}/`)}]:visible`)
      .first();
    await link.waitFor({ state: 'visible' });
    await Promise.all([
      this.page.waitForURL((u) => withoutTrailingSlash(u.pathname) === wanted),
      link.click(),
    ]);
  }

  async currentPath(): Promise<string> {
    return new URL(this.page.url()).pathname;
  }

  async back(): Promise<void> {
    await this.page.goBack({ waitUntil: 'domcontentloaded' });
  }

  async forward(): Promise<void> {
    await this.page.goForward({ waitUntil: 'domcontentloaded' });
  }
}
