import { World, setWorldConstructor } from '@cucumber/cucumber';
import type { Page, Response } from 'playwright';
import type { BrowserSession } from './browserLauncher';
import type { EnvConfig } from './config';
import type { ViewportProfile } from './profiles';
import { Properties } from './properties';
import { ArticlePage } from '../pages/ArticlePage';
import { ChannelPage } from '../pages/ChannelPage';
import { HomePage } from '../pages/HomePage';
import { NavigationPage } from '../pages/NavigationPage';

export interface PageObjects {
  home: HomePage;
  article: ArticlePage;
  channel: ChannelPage;
  navigation: NavigationPage;
}

export class CustomWorld extends World {
  session!: BrowserSession;
  page!: Page;
  profile!: ViewportProfile;
  config!: EnvConfig;
  lastResponse: Response | null = null;
  loggedIn = false;
  /** Number of links on the home page before scrolling (home steps). */
  linkCountBefore = 0;

  private properties?: Properties;
  private pageObjects?: PageObjects;

  /** Test data, loaded on first use so a broken file only fails the scenarios that read it. */
  get props(): Properties {
    return (this.properties ??= Properties.load());
  }

  /** Page_Objects built once, on first use, for this scenario's page. */
  get pages(): PageObjects {
    return (this.pageObjects ??= {
      home: new HomePage(this.page, this.profile),
      article: new ArticlePage(this.page, this.profile),
      channel: new ChannelPage(this.page, this.profile),
      navigation: new NavigationPage(this.page, this.profile),
    });
  }
}

setWorldConstructor(CustomWorld);
