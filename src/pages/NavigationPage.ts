import type { Response } from 'playwright';
import { BasePage } from './BasePage';

export class NavigationPage extends BasePage {
  async open(path: string): Promise<Response | null> {
    return this.goto(path);
  }

  /** Clicks the first visible link whose href ends with the given path. */
  async clickLinkEndingWith(href: string): Promise<void> {
    // data-qa-id container per the Locator_Map; the link itself has no id, so fall back to
    // the stable href attribute inside it.
    const container = this.qa({ desktop: 'first-sub-navbar', mobile: 'navbar' });
    // Links have no data-qa-id; fallback: stable href attribute inside the container.
    const link = container.locator(`a[href$="${href}"]:visible`).first();
    await link.waitFor({ state: 'visible' });
    await Promise.all([this.page.waitForURL((u) => u.pathname === href), link.click()]);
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
